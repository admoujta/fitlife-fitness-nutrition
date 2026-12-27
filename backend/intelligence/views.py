from drf_spectacular.utils import extend_schema_view, extend_schema
from core.schema import before, variants, record
from django.contrib.auth import get_user_model
from django.db import transaction
from django.db.models import Prefetch
from workouts.models import WorkoutSession
from django.shortcuts import get_object_or_404
from rest_framework.exceptions import APIException, ValidationError
from rest_framework.parsers import JSONParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.authentication import JWTAuthentication

from . import coach, demo, providers, quota, relay, retries, vision
from .models import Conversation, MealAnalysis, Message, PlannedSession, Program
from .serializers import (
    PrivateMessage, PrivatePhoto, AnalysisSerializer, Confirmation, ConversationInput, ConversationSerializer, MessageInput,
    MessageSerializer, PhotoInput, GoogleMessage, GooglePhoto, LocalMessage, LocalPhoto, ProgramSerializer, ScheduleInput, ConfirmStart,
)


class Conflict(APIException):
    status_code = 409
    default_detail = {"code": "conversation_changed"}


class PrivateView(APIView):
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated]
    parser_classes = [JSONParser]

    def validated(self, serializer):
        body = serializer(data=self.request.data)
        body.is_valid(raise_exception=True)
        return body.validated_data

    def history_page(self, queryset, size):
        before = self.request.query_params.get("before")
        if before is not None:
            if not before.isascii() or not before.isdigit() or len(before) > 19 or int(before) >= 2**63:
                raise ValidationError({"code": "invalid_cursor"})
            queryset = queryset.filter(pk__lt=before)
        return queryset.order_by("-pk")[:size]


@extend_schema_view(
    get=extend_schema(responses={200: record(configured="boolean", provider="string", demo="boolean", google_paid="boolean", local_inference="boolean", private_mac="boolean", remaining="integer")}),
)
class Status(PrivateView):
    def get(self, request):
        try:
            provider = providers.get_provider(request.user)
            if isinstance(provider, providers.PrivateMac):
                return Response(relay.presence(request.user))
        except providers.Unavailable:
            return Response({"configured": False, "provider": None, "remaining": 0})
        status = {"configured": True, "provider": provider.name, "demo": provider.demo,
                  "remaining": quota.remaining(request.user)}
        if isinstance(provider, providers.PaidGemini):
            status["google_paid"] = True
        if isinstance(provider, providers.Ollama):
            status["local_inference"] = True
        if provider.demo:
            status["prompts"] = demo.PROMPTS
        return Response(status)


@extend_schema_view(
    get=extend_schema(responses={200: record(image="string")}),
)
class SamplePhoto(PrivateView):
    def get(self, request):
        if not providers.get_provider(request.user).demo:
            raise providers.Unavailable()
        return Response({"image": demo.photo()})


@extend_schema_view(
    get=extend_schema(responses=ConversationSerializer(many=True)),
    post=extend_schema(request=ConversationInput, responses={201: ConversationSerializer}),
)
class Conversations(PrivateView):
    def get(self, request):
        threads = Conversation.objects.filter(user=request.user)
        return Response(ConversationSerializer(threads, many=True).data)

    @transaction.atomic
    def post(self, request):
        values = self.validated(ConversationInput)
        get_user_model().objects.select_for_update().get(pk=request.user.pk)
        if request_id := values.get("request_id"):
            existing = Conversation.objects.filter(user=request.user, request_id=request_id).first()
            if existing:
                return Response(ConversationSerializer(existing).data, status=201)
        if Conversation.objects.filter(user=request.user).count() >= 100:
            return Response({"code": "conversation_limit"}, status=409)
        thread = Conversation.objects.create(user=request.user, **values)
        return Response(ConversationSerializer(thread).data, status=201)


@extend_schema_view(
    delete=extend_schema(responses={204: None}),
)
class ConversationDetail(PrivateView):
    @transaction.atomic
    def delete(self, request, pk):
        get_object_or_404(Conversation.objects.select_for_update(), user=request.user, pk=pk).delete()
        return Response(status=204)


@extend_schema_view(
    get=extend_schema(responses=MessageSerializer(many=True), parameters=[before]),
    post=extend_schema(request=variants("CoachInput", demo.Question, GoogleMessage, LocalMessage, PrivateMessage, MessageInput), responses={201: MessageSerializer(many=True), 202: dict}),
)
class Messages(PrivateView):
    def get(self, request, pk):
        thread = get_object_or_404(Conversation, user=request.user, pk=pk)
        recent = list(self.history_page(thread.messages.select_related("program"), 100))
        return Response(MessageSerializer(recent[::-1], many=True).data)

    def post(self, request, pk):
        thread = get_object_or_404(Conversation, user=request.user, pk=pk)
        provider = providers.get_provider(request.user)
        if isinstance(provider, providers.PrivateMac):
            return relay.submit(request.user, self.validated(PrivateMessage), thread)
        if provider.demo:
            example = self.validated(demo.Question)
            request_id = example.get("request_id")
            lang = example["language"]
            values = {"content": demo.PROMPTS[example["prompt"]][lang], "language": lang, "share_context": False}
        else:
            inputs = {"ollama": LocalMessage, "gemini_paid": GoogleMessage, "openai": MessageInput}
            values = self.validated(inputs[provider.mode])
            values.pop("local_inference", None)
            values.pop("google_paid", None)
            values.pop("consent")
            request_id = values.pop("request_id", None)
        with retries.claim(request.user, request_id, thread) as receipt:
            if receipt and receipt.completed:
                recent = list(thread.messages.select_related("program").order_by("-pk")[:100])
                return Response(MessageSerializer(recent[::-1], many=True).data, status=201)
            quota.reserve(request.user)
            answer = coach.reply(provider, thread, **values)
            # Never hold database locks while waiting for an external API.
            with transaction.atomic():
                current = get_object_or_404(Conversation.objects.select_for_update(), user=request.user, pk=pk)
                if current.updated_at != thread.updated_at:
                    raise Conflict()
                common = dict(conversation=current, recipient=provider.mode, shared_context=values["share_context"])
                Message.objects.create(**common, role="user", content=values["content"])
                Message.objects.create(**common, role="assistant", **answer)
                retries.complete(receipt)
                current.save(update_fields=["updated_at"])
                recent = list(current.messages.select_related("program").order_by("-pk")[:100])
                return Response(MessageSerializer(recent[::-1], many=True).data, status=201)


@extend_schema_view(
    get=extend_schema(responses=AnalysisSerializer(many=True), parameters=[before]),
    post=extend_schema(request=variants("VisionInput", demo.Sample, GooglePhoto, LocalPhoto, PrivatePhoto, PhotoInput), responses={201: AnalysisSerializer, 202: dict}),
)
class Vision(PrivateView):
    def get(self, request):
        analyses = self.history_page(MealAnalysis.objects.filter(user=request.user), 50)
        return Response(AnalysisSerializer(analyses, many=True).data)

    def post(self, request):
        provider = providers.get_provider(request.user)
        if isinstance(provider, providers.PrivateMac):
            return relay.submit(request.user, self.validated(PrivatePhoto))
        inputs = {"ollama": LocalPhoto, "gemini_paid": GooglePhoto, "openai": PhotoInput, "gemini": demo.Sample}
        values = self.validated(inputs[provider.mode])
        with retries.claim(request.user, values.get("request_id")) as receipt:
            if receipt and receipt.completed:
                return Response(AnalysisSerializer(receipt.analysis).data, status=201)
            quota.reserve(request.user)
            image = demo.photo() if provider.demo else vision.sanitize_photo(values["image"])
            items = vision.detect(provider, image, values["language"])
            with transaction.atomic():
                analysis = MealAnalysis.objects.create(user=request.user, items=items)
                retries.complete(receipt, analysis)
            return Response(AnalysisSerializer(analysis).data, status=201)


@extend_schema_view(
    delete=extend_schema(responses={204: None}),
)
class VisionDetail(PrivateView):
    @transaction.atomic
    def delete(self, request, pk):
        get_object_or_404(MealAnalysis.objects.select_for_update(), user=request.user, pk=pk).delete()
        return Response(status=204)


@extend_schema_view(
    post=extend_schema(request=Confirmation, responses={201: AnalysisSerializer, 409: dict}),
)
class ConfirmAnalysis(PrivateView):
    def post(self, request, pk):
        values = self.validated(Confirmation)
        analysis = vision.confirm(request.user, pk, values["meal_type"], values["items"], values.get("date"))
        return Response(AnalysisSerializer(analysis).data, status=201)


@extend_schema_view(
    get=extend_schema(responses=ProgramSerializer(many=True)),
    post=extend_schema(request=ScheduleInput, responses={201: ProgramSerializer, 409: dict}),
)
class Programs(PrivateView):
    def get(self, request):
        sessions = PlannedSession.objects.select_related("workout")
        plans = Program.objects.filter(user=request.user).prefetch_related(Prefetch("sessions", queryset=sessions))
        return Response(ProgramSerializer(plans, many=True).data)

    @transaction.atomic
    def post(self, request):
        values = self.validated(ScheduleInput)
        get_user_model().objects.select_for_update().get(pk=request.user.pk)
        message = get_object_or_404(
            Message.objects.select_for_update(of=("self",)), conversation__user=request.user,
            pk=values["message"], role="assistant",
        )
        if (message.recipient not in ("gemini_paid", "ollama", "openai", "private_mac")
                or len(message.sessions) != len(values["dates"])):
            raise ValidationError({"code": "invalid_schedule"})
        plans = Program.objects.filter(user=request.user)
        if plans.filter(message=message).exists() or plans.count() >= 100:
            return Response({"code": "program_conflict"}, status=409)
        plan = Program.objects.create(user=request.user, message=message)
        PlannedSession.objects.bulk_create([
            PlannedSession(program=plan, date=date, instructions=text)
            for date, text in zip(values["dates"], message.sessions, strict=True)
        ])
        return Response(ProgramSerializer(plan).data, status=201)


@extend_schema_view(
    delete=extend_schema(responses={204: None}),
)
class ProgramDetail(PrivateView):
    @transaction.atomic
    def delete(self, request, pk):
        get_object_or_404(Program.objects.select_for_update(), user=request.user, pk=pk).delete()
        return Response(status=204)


@extend_schema_view(
    post=extend_schema(request=ConfirmStart, responses={k: record(id="integer", status="string") for k in (200, 201)}),
)
class StartSession(PrivateView):
    @transaction.atomic
    def post(self, request, pk):
        self.validated(ConfirmStart)
        item = get_object_or_404(PlannedSession.objects.select_for_update(), program__user=request.user, pk=pk)
        if item.workout_id:
            workout = get_object_or_404(WorkoutSession, user=request.user, pk=item.workout_id)
            return Response({"id": workout.id, "status": workout.status})
        workout = WorkoutSession.objects.create(
            user=request.user, title=item.instructions.splitlines()[0][:150], notes=item.instructions,
        )
        item.workout = workout
        item.save(update_fields=["workout"])
        return Response({"id": workout.id, "status": workout.status}, status=201)
