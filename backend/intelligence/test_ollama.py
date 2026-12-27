import base64
import json
import os
from unittest.mock import Mock, patch

from django.contrib.auth import get_user_model
from django.test import override_settings
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from .models import Conversation, MealAnalysis, Message
from .providers import Ollama
from .tests import photo


class LocalInferenceTests(APITestCase):
    status = "/api/ai/status/"
    consent = {"language": "fr", "consent": True, "local_inference": True}

    def setUp(self):
        self.enterContext(patch.dict(os.environ, FITLIFE_AI_PROVIDER="ollama", FITLIFE_AI_KEY=""))
        self.network = self.enterContext(patch("intelligence.providers.http.client.HTTPConnection"))
        self.external = self.enterContext(patch("intelligence.providers.http.client.HTTPSConnection",
                                                side_effect=AssertionError("cloud access")))
        self.member = get_user_model().objects.create_user("local-qa")
        self.client.credentials(HTTP_AUTHORIZATION="Bearer " + str(RefreshToken.for_user(self.member).access_token))
        thread = Conversation.objects.create(user=self.member, title="Test")
        self.messages = f"/api/ai/conversations/{thread.pk}/messages/"
        self.thread = thread
        self.tags = {"models": [{"name": Ollama.model, "digest": Ollama.digest}]}
        self.output = {"topic": "advice", "tips": [], "sessions": [], "follow_up": "none",
                       "reply": "Prends le temps de récupérer.", "suggestions": []}

    def responses(self, *values):
        def reply(value):
            if isinstance(value, Exception):
                return value
            response = Mock(status=200)
            response.read.return_value = json.dumps(value).encode()
            return response
        self.network.return_value.getresponse.side_effect = [reply(value) for value in values]

    def chat(self, value):
        return {"done": True, "done_reason": "stop", "message": {"role": "assistant", "content": json.dumps(value)}}

    def test_loopback_only_and_no_cloud_fallback(self):
        with override_settings(VERCEL_EDGE=True):
            self.assertFalse(self.client.get(self.status).json()["configured"])
        self.network.assert_not_called()
        for tags in ({"models": []}, {"models": [{"name": Ollama.model, "digest": "other"}]},
                     TimeoutError(), ConnectionRefusedError(), {"models": [{}]}):
            self.responses(tags)
            self.assertFalse(self.client.get(self.status).json()["configured"])
        self.responses(self.tags)
        self.assertTrue(self.client.get(self.status).json()["local_inference"])
        for call in self.network.call_args_list:
            self.assertEqual(call.args, ("127.0.0.1", 11434))
        self.external.assert_not_called()

    def test_consent_required_for_both_routes_and_not_transferable(self):
        for url, field in [(self.messages, {"content": "Bonjour"}), ("/api/ai/vision/", {"image": photo()})]:
            for flags in ({}, {"google_paid": True}, {"local_inference": 1}, {"local_inference": False}):
                self.responses(self.tags)
                body = {"language": "fr", "consent": True} | field | flags
                self.assertEqual(self.client.post(url, body, format="json").status_code, 400)
        for call in self.network.return_value.request.call_args_list:
            self.assertEqual(call.args, ("GET", "/api/tags"))
        self.assertFalse(MealAnalysis.objects.exists())

    def test_free_text_and_history_only_for_the_consented_recipient(self):
        for recipient, shared in (("gemini_paid", False), ("ollama", True), ("ollama", False)):
            Message.objects.create(conversation=self.thread, role="user", recipient=recipient,
                                   shared_context=shared, content="local" if recipient == "ollama" and not shared else "private")
        self.responses(self.tags, self.chat(self.output))
        response = self.client.post(self.messages, self.consent | {"content": "Conseil ?"}, format="json")
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()[-1]["recipient"], "ollama")
        call = self.network.return_value.request.call_args
        self.assertEqual(call.args, ("POST", "/api/chat"))
        body = json.loads(call.kwargs["body"])
        self.assertEqual(body["model"], Ollama.model)
        self.assertFalse(body["stream"])
        self.assertEqual(body["keep_alive"], "10m")
        data = json.loads(body["messages"][1]["content"].split("\n", 1)[1])
        self.assertEqual(data["history"], [{"role": "user", "content": "local"}])
        self.assertEqual(data["training"], {})

    def meal(self, item):
        values = {field: item[field] for field in ("calories", "protein", "carbs", "fat")}
        return self.chat({"scene": "meal", "items": [{
            "name": item["name"], "portion_grams": item["grams"], "per_100g": values,
            "confidence": item["confidence"],
        }]})

    def test_only_cleaned_jpeg_reaches_local_model(self):
        item = {"name": "Tomate", "grams": 90, "calories": 18, "protein": 1, "carbs": 4, "fat": 0,
                "confidence": "low"}
        self.responses(self.tags, self.meal(item))
        response = self.client.post("/api/ai/vision/", self.consent | {"image": photo()}, format="json")
        self.assertEqual(response.status_code, 201)
        data = json.loads(self.network.return_value.request.call_args.kwargs["body"])
        encoded, = data["messages"][1]["images"]
        self.assertNotIn(b"private trailing data", base64.b64decode(encoded))
        self.assertEqual(response.json()["items"], [item])
        self.assertNotIn(encoded, json.dumps(response.json()))

    def test_arabic_photo_names_must_use_arabic_script(self):
        item = {"name": "Pizza", "grams": 120, "calories": 230, "protein": 10, "carbs": 25, "fat": 9,
                "confidence": "low"}
        for name, status in (("Pizza", 502), ("بيتزا", 201)):
            self.responses(self.tags, self.meal(item | {"name": name}))
            response = self.client.post("/api/ai/vision/", self.consent | {"language": "ar", "image": photo()},
                                        format="json")
            self.assertEqual(response.status_code, status)
        self.assertEqual(MealAnalysis.objects.count(), 1)

    def test_estimates_cannot_exceed_one_hundred_grams_of_macros(self):
        item = {"name": "Dish", "grams": 300, "calories": 450, "protein": 25, "carbs": 70, "fat": 35,
                "confidence": "high"}
        self.responses(self.tags, self.meal(item))
        response = self.client.post("/api/ai/vision/", self.consent | {"image": photo()}, format="json")
        self.assertEqual(response.status_code, 502)
        self.assertFalse(MealAnalysis.objects.exists())

    def test_local_photo_refusal_overrides_generated_foods(self):
        self.responses(self.tags, self.chat({"scene": "person", "items": [{"name": "example"}]}))
        response = self.client.post("/api/ai/vision/", self.consent | {"image": photo()}, format="json")
        self.assertEqual(response.status_code, 422)
        self.assertFalse(MealAnalysis.objects.exists())

    def test_failure_or_incomplete_generation_never_saves_an_answer(self):
        for value, status in [(TimeoutError(), 504), (ConnectionError(), 503), ({}, 502),
                              (self.chat(self.output) | {"done_reason": "length"}, 502)]:
            self.responses(self.tags, value)
            result = self.client.post(self.messages, self.consent | {"content": "Hello"}, format="json")
            self.assertEqual(result.status_code, status)
        self.assertFalse(Message.objects.exists())
