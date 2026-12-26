import json
import os
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.test import override_settings
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from nutrition.models import MealEntry
from workouts.models import Exercise

from . import demo
from .models import Conversation, MealAnalysis, Message, RequestBudget
from .providers import Gemini


@override_settings(DEBUG=True)
class GeminiTests(APITestCase):
    common = {"language": "fr", "consent": True, "google_demo": True}
    question = {**common, "prompt": "plan"}
    photo = {**common, "sample": "apple"}
    vision = "/api/ai/vision/"
    status = "/api/ai/status/"
    answer = {"topic": "program", "tips": [], "follow_up": "none",
              "sessions": [[{"name": "Squat", "sets": 2, "effort": "easy"}]]}

    def setUp(self):
        self.enterContext(patch.dict(os.environ, FITLIFE_AI_PROVIDER="gemini", FITLIFE_AI_KEY="x"*40))
        self.conn = self.enterContext(patch("intelligence.providers.http.client.HTTPSConnection"))
        self.response = self.conn.return_value.getresponse.return_value
        self.response.status = 200
        self.reply(self.answer)
        self.user = get_user_model().objects.create_user("PRIVATE_USERNAME")
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {RefreshToken.for_user(self.user).access_token}")
        self.thread = Conversation.objects.create(user=self.user, title="PRIVATE_TITLE")
        self.path = f"/api/ai/conversations/{self.thread.pk}/messages/"
        Exercise.objects.create(name="Squat", muscle_group="Legs", equipment="PRIVATE_EQUIPMENT")

    def reply(self, value, finish="STOP"):
        self.response.read.return_value = json.dumps({"candidates": [{
            "finishReason": finish, "content": {"parts": [{"text": json.dumps(value)}]},
        }]}).encode()

    def post(self, data):
        return self.client.post(self.path, data, format="json")

    def payload(self):
        self.assertEqual(self.conn.call_args.args[0], Gemini.host)
        call = self.conn.return_value.request.call_args
        self.assertEqual(call.args, ("POST", f"/v1beta/models/{Gemini.model}:generateContent"))
        self.assertIn("x-goog-api-key", call.kwargs["headers"])
        self.assertNotIn(b"PRIVATE", call.kwargs["body"])
        payload = json.loads(call.kwargs["body"])
        config = payload["generationConfig"]
        self.assertEqual(config["responseMimeType"], "application/json")
        self.assertFalse(config["responseJsonSchema"]["additionalProperties"])
        return payload["contents"][0]["parts"]

    def test_configuration_and_access(self):
        status = self.client.get(self.status).json()
        self.assertTrue(status["demo"])
        self.assertEqual(status["provider"], "Google Gemini")
        self.assertEqual(status["prompts"], demo.PROMPTS)
        with override_settings(DEBUG=False):
            self.assertFalse(self.client.get(self.status).json()["configured"])
            self.assertEqual(self.post(self.question).status_code, 503)
        for key in ("", "sk-" + "x"*40, "bad\nkey"):
            with patch.dict(os.environ, FITLIFE_AI_KEY=key):
                self.assertFalse(self.client.get(self.status).json()["configured"])
        self.client.credentials()
        self.assertEqual(self.client.get(self.vision + "sample/").status_code, 401)
        self.assertEqual(self.post(self.question).status_code, 401)
        self.conn.assert_not_called()

    def test_reject_personal_data_and_wrong_consent_before_quota(self):
        for changes in ({"share_context": True}, {"content": "PRIVATE"}, {"prompt": "unknown"},
                        {"language": "es"}, {"google_demo": 1}, {"consent": False}, {"google_demo": "true"}):
            self.assertEqual(self.post({**self.question, **changes}).status_code, 400)
        for changes in ({"image": demo.photo()}, {"sample": "../other"}, {"google_demo": False}):
            res = self.client.post(self.vision, {**self.photo, **changes}, format="json")
            self.assertEqual(res.status_code, 400)
        self.assertEqual(self.post({"content": "old client", "language": "fr", "consent": True}).status_code, 400)
        with patch.dict(os.environ, FITLIFE_AI_PROVIDER="openai", FITLIFE_AI_KEY="sk-" + "x"*40):
            self.assertEqual(self.post(self.question).status_code, 400)
        self.conn.assert_not_called()
        self.assertFalse(RequestBudget.objects.exists())

    @patch("intelligence.coach.context", side_effect=AssertionError("Unexpected profile access"))
    def test_multilingual_follow_up_excludes_private_messages(self, context):
        Message.objects.create(conversation=self.thread, role="user", content="PRIVATE_TEXT")
        Message.objects.create(conversation=self.thread, role="assistant", content="PRIVATE_REPLY")
        Message.objects.create(conversation=self.thread, role="user", content=demo.PROMPTS["weights"]["en"],
                               shared_context=True)
        for i, (lang, heading) in enumerate((("fr", "Séance 1"), ("en", "Session 1"), ("ar", "الحصة ١"))):
            result = self.post({**self.question, "language": lang, "prompt": "short" if i else "plan"})
            self.assertEqual(result.status_code, 201)
            self.assertIn(heading, result.json()[-1]["content"])
            data = json.loads(self.payload()[0]["text"])
            self.assertEqual(data["training"], {})
            self.assertEqual(len(data["history"]), i)
            if i:
                self.assertEqual(data["history"][0]["content"], demo.PROMPTS["plan"]["fr"])
        context.assert_not_called()

    def test_sample_picture_only_and_no_journal_write(self):
        sample = self.client.get(self.vision + "sample/").json()
        self.assertEqual(sample["image"], demo.photo())
        self.conn.assert_not_called()
        self.reply({"items": [{"name": "Pomme", "grams": 180, "calories": 52, "confidence": "low",
                               "protein": 0.3, "fat": 0.2, "carbs": 14}]})
        result = self.client.post(self.vision, self.photo, format="json")
        self.assertEqual(result.status_code, 201)
        self.assertEqual(self.payload()[1]["inlineData"], {"mimeType": "image/jpeg", "data": demo.photo()})
        self.assertNotIn("image", result.json())
        self.assertFalse(MealEntry.objects.exists())
        self.reply({"items": [{"name": "invalid"}]})
        self.assertEqual(self.client.post(self.vision, self.photo, format="json").status_code, 502)
        self.assertEqual(MealAnalysis.objects.count(), 1)

    def test_timeout_limit_and_no_fallback(self):
        self.response.status = 429
        self.response.getheader.return_value = "32"
        response = self.post(self.question)
        self.assertEqual(response.status_code, 429)
        self.assertEqual(response["Retry-After"], "32")
        for status, expected in [(403, 503), (500, 502), (504, 504)]:
            self.response.status = status
            self.assertEqual(self.post(self.question).status_code, expected)
        self.assertEqual(self.client.post(self.vision, self.photo, format="json").status_code, 429)
        self.assertEqual(self.conn.call_count, 4)
        self.assertFalse(Message.objects.exists())

    def test_refusal_or_invalid_json_never_saved(self):
        self.reply(self.answer, "SAFETY")
        self.assertEqual(self.post(self.question).status_code, 422)
        self.reply(self.answer, "MAX_TOKENS")
        self.assertEqual(self.post(self.question).status_code, 502)
        self.response.read.return_value = b'{"promptFeedback":{"blockReason":"SAFETY"}}'
        self.assertEqual(self.post(self.question).status_code, 422)
        self.response.read.return_value = b'PRIVATE upstream message'
        response = self.post(self.question)
        self.assertEqual(response.status_code, 502)
        self.assertNotIn(b"PRIVATE", response.content)
        self.assertFalse(Message.objects.exists())
