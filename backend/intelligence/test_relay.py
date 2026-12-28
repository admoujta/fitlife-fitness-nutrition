import base64
import os
import time
import uuid
from datetime import timedelta
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.core.management import call_command
from django.utils.timezone import now
from nacl.public import Box, PrivateKey
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from . import quota, wire
from .models import AgentState, Conversation, MealAnalysis, Message, PrivateJob
from .tests import photo


class RelayTests(APITestCase):
    status_url = "/api/ai/status/"
    agent_url = "/api/ai/agent/"
    vision_url = "/api/ai/vision/"

    def setUp(self):
        server, mac = PrivateKey.generate(), PrivateKey.generate()
        self.enterContext(patch.dict(os.environ, FITLIFE_AI_PROVIDER="private_mac",
                                    FITLIFE_AGENT_PUBLIC=bytes(mac.public_key).hex(),
                                    FITLIFE_RELAY_PRIVATE=bytes(server).hex()))
        self.box = Box(mac, server.public_key)
        self.session = str(uuid.uuid4())
        self.owner = get_user_model().objects.create_user("pilot")
        self.other = get_user_model().objects.create_user("outsider")
        self.group = Group.objects.create(name="fitlife-private-mac")
        self.owner.groups.add(self.group)
        self.login(self.owner)
        self.thread = Conversation.objects.create(user=self.owner, title="Test")
        self.messages = f"/api/ai/conversations/{self.thread.id}/messages/"
        uid = str(uuid.uuid4())
        self.progress = f"/api/ai/jobs/{uid}/"
        self.common = dict(language="fr", request_id=uid, private_mac=True, consent=True)
        self.question = dict(self.common, content="Conseil de test confidentiel")
        self.output = dict(topic="advice", reply="Réponse de test", tips=[], sessions=[],
                           suggestions=[], follow_up="none")

    def login(self, user):
        self.client.credentials(HTTP_AUTHORIZATION="Bearer " + str(RefreshToken.for_user(user).access_token))

    def post(self, url, data, expected=202):
        r = self.client.post(url, data, format="json", secure=True)
        self.assertEqual(r.status_code, expected)
        return r.json() if r.content else None

    def machine(self, action="pull", **fields):
        nonce, body = wire.request(self.box, self.session, action, **fields)
        result = self.post(self.agent_url, body, 200)
        return wire.decode(self.box, "server-v1:" + nonce, result["packet"])

    def test_machine_auth_tls_replay_and_expiry(self):
        self.post(self.agent_url, {}, 401)
        _, body = wire.request(self.box, self.session, "pull")
        self.assertEqual(self.client.post(self.agent_url, body, format="json").status_code, 403)
        self.post(self.agent_url, {"packet": body["packet"][:-5] + "AAAA"}, 401)
        stale = dict(time=int(time.time()) - 90, nonce=uuid.uuid4().hex, session=self.session, action="pull")
        self.post(self.agent_url, {"packet": wire.encode(self.box, "agent-v1", stale)}, 401)
        self.post(self.agent_url, body, 200)
        self.post(self.agent_url, body, 409)
        _, foreign = wire.request(self.box, str(uuid.uuid4()), "pull")
        self.post(self.agent_url, foreign, 409)

    def test_offline_and_stop_do_not_spend_unclaimed_quota(self):
        status = self.client.get(self.status_url).json()
        self.assertTrue(status["private_mac"])
        self.assertFalse(status["configured"])
        self.post(self.messages, self.question, 503)
        self.machine()
        self.assertTrue(self.client.get(self.status_url).json()["configured"])
        self.post(self.messages, self.question)
        self.machine("stop")
        self.assertEqual(self.client.get(self.progress).json()["error"], 503)
        self.assertEqual(quota.remaining(self.owner), 20)
        self.assertFalse(PrivateJob.objects.get().payload)

    def test_consent_and_cross_account_isolation(self):
        self.machine()
        for url, value in ((self.messages, self.question), (self.vision_url, dict(self.common, image=photo()))):
            for change in ({"private_mac": 1}, {"consent": False}, {"local_inference": True}, {"request_id": None}):
                self.post(url, value | change, 400)
        self.post(self.messages, self.question)
        self.login(self.other)
        self.assertFalse(self.client.get(self.status_url).json()["configured"])
        self.other.groups.add(self.group)
        self.assertEqual(self.client.get(self.progress).status_code, 404)
        self.post(self.messages, self.question, 404)
        self.owner.groups.clear()
        self.assertEqual(self.machine(), {})
        self.assertEqual(quota.remaining(self.owner), 20)

    def test_encrypted_lifecycle_duplicate_and_history(self):
        self.machine()
        for recipient, shared in (("private_mac", True), ("ollama", False), ("private_mac", False)):
            Message.objects.create(conversation=self.thread, role="user", content="history",
                                   recipient=recipient, shared_context=shared)
        self.post(self.messages, self.question)
        self.post(self.messages, self.question)
        self.post(self.messages, self.question | {"content": "changed"}, 409)
        job = PrivateJob.objects.get()
        for encrypted in (job.context, job.payload):
            self.assertNotIn(self.question["content"].encode(), bytes(encrypted))
        task = self.machine()
        self.assertEqual(task["task"]["data"]["history"], [{"role": "user", "content": "history"}])
        self.assertEqual(self.machine(), {})
        self.assertEqual(self.client.get(self.progress).json()["state"], "running")
        self.assertFalse(PrivateJob.objects.get().payload)
        args = dict(lease=task["lease"], result=self.output)
        self.assertTrue(self.machine("result", **args)["accepted"])
        self.assertFalse(self.machine("result", **args)["accepted"])
        latest = self.client.get(self.progress).json()
        self.assertEqual(latest[-1]["content"], self.output["reply"])
        self.assertEqual(self.post(self.messages, self.question, 201), latest)
        self.assertEqual(Message.objects.filter(role="assistant").count(), 1)
        self.assertFalse(PrivateJob.objects.get().context)
        self.assertEqual(quota.remaining(self.owner), 19)

    def test_vision_sanitization_and_invalid_output(self):
        self.machine()
        self.post(self.vision_url, dict(self.common, image=photo()))
        task = self.machine()
        self.assertNotIn(b"private trailing data", base64.b64decode(task["task"]["image"]))
        self.machine("result", lease=task["lease"], result={"unexpected": True})
        self.assertEqual(self.client.get(self.progress).json()["error"], 502)
        self.assertFalse(MealAnalysis.objects.exists())
        self.assertEqual(quota.remaining(self.owner), 19)

    def test_stale_worker_expired_task_and_purge(self):
        self.machine()
        self.post(self.messages, self.question)
        task = self.machine()
        AgentState.objects.update(seen=now() - timedelta(minutes=1))
        self.assertEqual(self.client.get(self.progress).json()["error"], 503)
        self.assertFalse(self.machine("result", lease=task["lease"], result=self.output)["accepted"])
        self.assertFalse(Message.objects.exists())
        PrivateJob.objects.update(expires=now() - timedelta(seconds=1))
        call_command("purge_security")
        self.assertFalse(PrivateJob.objects.exists())

    def test_stale_presence_drops_orphan_payload_and_deadline_prevents_late_commit(self):
        self.machine()
        self.post(self.messages, self.question)
        AgentState.objects.update(seen=now() - timedelta(minutes=1))
        self.assertFalse(self.client.get(self.status_url).json()["configured"])
        self.assertFalse(PrivateJob.objects.get().context)
        self.assertFalse(PrivateJob.objects.get().payload)
        self.machine()
        self.post(self.messages, self.question | {"request_id": str(uuid.uuid4())})
        task = self.machine()
        PrivateJob.objects.filter(state="running").update(expires=now() - timedelta(seconds=1))
        self.assertFalse(self.machine("result", lease=task["lease"], result=self.output)["accepted"])
        self.assertEqual(PrivateJob.objects.get(error=504).state, "failed")
        self.assertFalse(Message.objects.exists())

    def test_only_one_pending_per_user_and_failure_on_changed_conversation(self):
        self.machine()
        self.post(self.messages, self.question)
        self.post(self.messages, self.question | {"request_id": str(uuid.uuid4())}, 429)
        task = self.machine()
        self.thread.save()
        self.machine("result", lease=task["lease"], result=self.output)
        self.assertEqual(self.client.get(self.progress).json()["error"], 409)
        self.assertFalse(Message.objects.exists())
