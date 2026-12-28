"""Private Mac relay. No network calls inside transactions."""
import json
import os
import time
import uuid
from datetime import timedelta

from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils.crypto import salted_hmac
from django.utils.timezone import now
from drf_spectacular.utils import extend_schema
from nacl.exceptions import CryptoError
from rest_framework.exceptions import APIException, Throttled, ValidationError
from rest_framework.parsers import JSONParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from core.security import reserve as limit
from . import coach, providers, quota, vision, wire
from .models import AgentState, Conversation, MealAnalysis, Message, PrivateJob
from .serializers import AnalysisSerializer, MessageSerializer

ACTIVE = ("queued", "running")
MAX_AGE = timedelta(seconds=220)
HEARTBEAT = timedelta(seconds=22)
MODE = providers.PrivateMac.mode


def keys():
    if os.getenv("FITLIFE_AI_PROVIDER") != MODE:
        raise providers.Unavailable()
    try:
        return wire.channel(os.environ["FITLIFE_RELAY_PRIVATE"], os.environ["FITLIFE_AGENT_PUBLIC"])
    except (KeyError, ValueError, TypeError, CryptoError):
        raise providers.Unavailable() from None


def online(state):
    return bool(state and state.seen and state.seen > now() - HEARTBEAT)


def presence(user):
    keys()
    state = AgentState.objects.filter(pk=1).first()
    if state and not online(state) and active().exists():
        # A terminated agent cannot send "stop". Recheck under the admission lock.
        with transaction.atomic():
            state = AgentState.objects.select_for_update().get(pk=1)
            if not online(state):
                clear(active(), 503)
    return {"configured": online(state),
            "provider": providers.PrivateMac.name, "private_mac": True,
            "demo": False, "remaining": quota.remaining(user)}


def active():
    return PrivateJob.objects.filter(state__in=ACTIVE)


def clear(jobs, code):
    jobs.update(state="failed", error=code, payload=b"", context=b"", lease=None,
                expires=now() + timedelta(days=1))


def sweep():
    clear(active().filter(expires__lte=now()), 504)
    PrivateJob.objects.filter(expires__lte=now()).exclude(state__in=ACTIVE).delete()


def response(job):
    if job.state == "done":
        if job.analysis_id:
            return Response(AnalysisSerializer(job.analysis).data, status=201)
        recent = job.thread.messages.select_related("program").order_by("-pk")[:100]
        return Response(MessageSerializer(list(recent)[::-1], many=True).data, status=201)
    if job.state == "failed":
        return Response({"state": "failed", "error": job.error, "request_id": str(job.request_id)})
    return Response({"request_id": str(job.request_id), "state": job.state}, status=202)


def submit(user, values, thread=None):
    box = keys()
    uid = values.pop("request_id")
    values.pop("consent")
    values.pop("private_mac")
    limit("private_submit", str(user.pk), 12, 60)
    canonical = json.dumps(values, sort_keys=True, separators=(",", ":"))
    fingerprint = salted_hmac(f"private:{user.pk}:{uid}", canonical, algorithm="sha256").hexdigest()
    sweep()
    existing = PrivateJob.objects.filter(user=user, request_id=uid)

    def retry(job):
        if job.thread_id != getattr(thread, "pk", None) or job.fingerprint != fingerprint:
            return Response({"code": "request_conflict"}, status=409)
        return response(job)

    prior = existing.first()
    if prior:
        return retry(prior)
    if not online(AgentState.objects.filter(pk=1).first()):
        raise providers.Unavailable()
    if not quota.remaining(user):
        raise Throttled()
    if thread:
        task = coach.prepare(providers.PrivateMac(), thread, **values)
        # History and catalog are only used during inference. Do not retain them in
        # the validation context once the Mac has taken the encrypted payload.
        fields = ("language", "training", "plan", "last_question")
        context = {"data": {k: task["data"][k] for k in fields if k in task["data"]},
                   "share": values["share_context"]}
    else:
        image = vision.sanitize_photo(values["image"])
        if len(image) > 2500000:
            raise ValidationError({"code": "invalid_image"})
        task = dict(instructions=vision.INSTRUCTIONS, data={"language": values["language"]},
                    schema=vision.SCHEMA, image=image)
        context = {}
    payload = wire.seal(box, f"task:{user.pk}:{uid}", task)
    metadata = wire.seal(box, f"context:{user.pk}:{uid}", context)
    with transaction.atomic():
        state = AgentState.objects.select_for_update().get(pk=1)
        prior = existing.first()
        if prior:
            return retry(prior)
        if not online(state):
            raise providers.Unavailable()
        if active().count() >= 2 or active().filter(user=user).exists():
            raise Throttled(wait=5)
        if thread and not Conversation.objects.select_for_update().filter(
                pk=thread.pk, user=user, updated_at=thread.updated_at).exists():
            return Response({"code": "conversation_changed"}, status=409)
        job = PrivateJob.objects.create(user=user, request_id=uid, thread=thread,
                                        version=thread.updated_at if thread else None, fingerprint=fingerprint,
                                        payload=payload, context=metadata, expires=now() + MAX_AGE)
        return response(job)


class Progress(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(responses={
        202: {"type": "object", "properties": {"state": {"enum": ["queued", "running"], "type": "string"},
                                                "request_id": {"type": "string", "format": "uuid"}}},
        200: {"oneOf": [
            {"type": "array", "items": {"$ref": "#/components/schemas/Message"}},
            {"$ref": "#/components/schemas/Analysis"},
            {"type": "object", "required": ["state", "error", "request_id"],
             "properties": {"state": {"type": "string", "enum": ["failed"]},
                            "error": {"type": "integer"}, "request_id": {"type": "string", "format": "uuid"}}}
        ]},
    })
    def get(self, request, request_id):
        if not isinstance(providers.get_provider(request.user), providers.PrivateMac):
            raise providers.Unavailable()
        limit("private_poll", str(request.user.pk), 60, 60)
        job = get_object_or_404(PrivateJob, user=request.user, request_id=request_id)
        if job.state in ACTIVE:
            if job.expires <= now() or not online(AgentState.objects.filter(pk=1).first()):
                clear(active().filter(pk=job.pk), 504 if job.expires <= now() else 503)
                job.refresh_from_db()
        result = response(job)
        if result.status_code == 201:
            result.status_code = 200
        return result


def allowed(job):
    return job.user.is_active and job.user.groups.filter(name="fitlife-private-mac").exists()


def take(box):
    if active().filter(state="running").exists():
        return {}
    job = active().select_for_update().filter(state="queued").order_by("created").first()
    if not job:
        return {}
    try:
        if not allowed(job):
            raise providers.Unavailable()
        task = wire.unseal(box, f"task:{job.user_id}:{job.request_id}", job.payload)
        quota.reserve(job.user)
    except (CryptoError, APIException) as exc:
        clear(active().filter(pk=job.pk), getattr(exc, "status_code", 503))
        return {}
    job.state = "running"
    job.lease = uuid.uuid4()
    job.payload = b""
    job.expires = now() + timedelta(seconds=115)
    job.save(update_fields=["state", "lease", "payload", "expires"])
    return {"lease": str(job.lease), "task": task, "deadline": job.expires.timestamp()}


@transaction.atomic
def commit(box, job, result):
    if not allowed(job):
        raise providers.Unavailable()
    if job.thread_id:
        thread = Conversation.objects.select_for_update().filter(
            pk=job.thread_id, user_id=job.user_id, updated_at=job.version).first()
        if not thread:
            return False
        saved = wire.unseal(box, f"context:{job.user_id}:{job.request_id}", job.context)
        answer = coach.render(saved["data"], result)
        common = dict(conversation=thread, recipient=MODE, shared_context=saved["share"])
        Message.objects.create(**common, role="user", content=saved["data"]["last_question"])
        Message.objects.create(**common, role="assistant", **answer)
        thread.save(update_fields=["updated_at"])
    else:
        items = vision.validate_result(result)
        job.analysis = MealAnalysis.objects.create(user=job.user, items=items)
    job.state = "done"
    job.context = b""
    job.lease = None
    job.expires = now() + timedelta(days=1)
    job.save(update_fields=["context", "state", "analysis", "expires", "lease"])
    return True


def finish(box, packet):
    lease = uuid.UUID(packet["lease"])
    job = active().select_for_update().filter(state="running", lease=lease, expires__gt=now()).first()
    if not job:
        return {"accepted": False}
    error = packet.get("error")
    if error not in (422, 502, 503, 504):
        try:
            if commit(box, job, packet["result"]):
                return {"accepted": True}
            error = 409
        except APIException as exc:
            error = exc.status_code
        except (CryptoError, ValueError, KeyError, TypeError, AttributeError):
            error = 502
    clear(active().filter(pk=job.pk), error)
    return {"accepted": True}


class Machine(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    parser_classes = [JSONParser]

    @extend_schema(exclude=True)
    def post(self, request):
        if not request.is_secure():
            return Response(status=403)
        try:
            box = keys()
            packet = wire.decode(box, "agent-v1", request.data["packet"])
            session = uuid.UUID(packet["session"])
            nonce = uuid.UUID(packet["nonce"]).hex
            action = packet["action"]
            if (action not in ("pull", "pulse", "result", "stop") or type(packet["time"]) is not int
                    or abs(time.time() - packet["time"]) > 45):
                raise ValueError()
            return self.exchange(box, session, nonce, action, packet)
        except (KeyError, CryptoError, ValueError, TypeError, AttributeError, providers.Unavailable):
            return Response(status=401)

    @transaction.atomic
    def exchange(self, box, session, nonce, action, packet):
        state, _ = AgentState.objects.select_for_update().get_or_create(pk=1)
        stamp = int(time.time())
        nonces = {k: t for k, t in state.nonces.items() if stamp - t < 95}
        if nonce in nonces or len(nonces) >= 128:
            return Response(status=409)
        if state.session != session and (online(state) or action != "pull"):
            return Response(status=409)
        sweep()
        if not online(state) or action == "stop":
            clear(active(), 503)
        state.nonces = {**nonces, nonce: stamp}
        state.session = session if action != "stop" else None
        state.seen = now() if action != "stop" else None
        state.save()
        result = {}
        if action == "pull":
            result = take(box)
        if action == "result":
            result = finish(box, packet)
        return Response({"packet": wire.encode(box, "server-v1:" + nonce, result)})
