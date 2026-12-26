import base64
import json
import os
from io import BytesIO
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.utils import timezone
from PIL import Image
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from accounts.models import UserProfile
from nutrition.models import Food, MealEntry
from progress.models import Goal
from workouts.models import Exercise, WorkoutSession

from .models import Conversation, MealAnalysis, Message, RequestBudget


def photo(fmt="JPEG", size=(40, 40)):
    image = BytesIO()
    Image.new("RGB", size, "red").save(image, fmt)
    return base64.b64encode(image.getvalue() + b"private trailing data").decode()


class IntelligenceTests(APITestCase):
    conversations = "/api/ai/conversations/"
    status = "/api/ai/status/"
    vision = "/api/ai/vision/"
    prompt = {"content": "Ma progression ?", "language": "fr", "consent": True}
    estimate = {"name": "Pomme", "grams": 150, "calories": 52, "protein": 0.3,
                "carbs": 14, "fat": 0.2, "confidence": "low"}
    advice = {"topic": "history", "tips": ["progress"], "follow_up": "none", "sessions": []}
    upload = {"language": "fr", "consent": True, "image": photo()}

    def setUp(self):
        self.one, self.two = [get_user_model().objects.create_user(username=name) for name in ("one", "two")]
        self.authenticate(self.one)
        self.thread = Conversation.objects.create(user=self.one, title="Test")
        self.thread_url = f"{self.conversations}{self.thread.pk}/"
        self.messages = self.thread_url + "messages/"
        self.enterContext(patch.dict(os.environ, FITLIFE_AI_KEY="sk-" + "x" * 40, FITLIFE_AI_PROVIDER="openai"))
        self.connection = self.enterContext(patch("intelligence.providers.http.client.HTTPSConnection"))
        self.upstream = self.connection.return_value.getresponse.return_value
        self.upstream.status = 200
        self.output(self.advice)

    def authenticate(self, user):
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {RefreshToken.for_user(user).access_token}")

    def output(self, content):
        self.upstream.read.return_value = json.dumps({"choices": [{
            "finish_reason": "stop", "message": {"content": json.dumps(content)},
        }]}).encode()

    def payload(self):
        return json.loads(self.connection.return_value.request.call_args.kwargs["body"])

    def post(self, path, data):
        return self.client.post(path, data, format="json")

    def test_jwt_only_and_isolation(self):
        self.client.credentials()
        for path in [self.conversations, self.status, self.vision, self.messages]:
            self.assertEqual(self.client.get(path).status_code, 401)
        self.authenticate(self.two)
        self.assertEqual(self.client.get(self.conversations).json(), [])
        self.assertEqual(self.client.get(self.messages).status_code, 404)
        self.assertEqual(self.post(self.messages, self.prompt).status_code, 404)
        self.assertEqual(self.client.delete(self.thread_url).status_code, 404)
        self.connection.assert_not_called()

    def test_unconfigured_and_invalid_key(self):
        with patch.dict(os.environ, FITLIFE_AI_KEY=""):
            self.assertFalse(self.client.get(self.status).json()["configured"])
            for path, data in [(self.messages, self.prompt), (self.vision, self.upload)]:
                response = self.post(path, data)
                self.assertEqual(response.status_code, 503)
                self.assertEqual(response.json()["code"], "ai_unavailable")
        self.connection.assert_not_called()
        self.upstream.status = 401
        self.assertEqual(self.post(self.messages, self.prompt).status_code, 503)
        self.assertFalse(Message.objects.exists())

    def test_permission_must_be_literal_true(self):
        for consent in (1, False, "true", None):
            self.assertEqual(self.post(self.messages, {**self.prompt, "consent": consent}).status_code, 400)
            self.assertEqual(self.post(self.vision, {**self.upload, "consent": consent}).status_code, 400)
        for fields in [{"share_context": 1}, {"role": "assistant"}, {"content": "x" * 1001}, {"language": "xx"}]:
            self.assertEqual(self.post(self.messages, {**self.prompt, **fields}).status_code, 400)
        self.connection.assert_not_called()
        self.assertFalse(RequestBudget.objects.exists())

    def test_history_is_private_mutable_and_scoped(self):
        created = self.post(self.conversations, {"title": "Plan"})
        self.assertEqual(created.status_code, 201)
        self.assertEqual(len(self.client.get(self.conversations).json()), 2)
        response = self.post(self.messages, self.prompt)
        self.assertEqual(response.status_code, 201)
        self.assertEqual([message["role"] for message in response.json()], ["user", "assistant"])
        self.assertIn("autorise", response.json()[1]["content"])
        self.assertEqual(self.client.get(self.messages).json(), response.json())
        self.assertEqual(self.client.get(f"{self.conversations}{created.json()['id']}/messages/").json(), [])
        self.assertEqual(self.client.delete(self.thread_url).status_code, 204)
        self.assertFalse(Message.objects.exists())

    def test_minimal_facts_revoke_without_replaying_shared_history(self):
        UserProfile.objects.create(user=self.one, activity_level="intermediate")
        Goal.objects.create(user=self.one, weekly_workout_target=3, daily_calorie_target=2200)
        for user in (self.one, self.two):
            session = WorkoutSession.objects.create(user=user, title="PRIVATE", notes="PRIVATE")
            session.ended_at = timezone.now()
            session.status = "completed"
            session.save()
        shared = self.post(self.messages, {**self.prompt, "share_context": True})
        self.assertEqual(shared.status_code, 201)
        self.assertIn("jours · 1", shared.json()[-1]["content"])
        self.assertIn("enregistré · 3", shared.json()[-1]["content"])
        request = self.payload()
        self.assertFalse(request["store"])
        sent = request["messages"][1]["content"][0]["text"]
        self.assertNotIn("PRIVATE", sent)
        self.assertNotIn("2200", sent)
        self.assertEqual(json.loads(sent)["training"]["profile"]["activity_level"], "intermediate")
        self.assertEqual(self.post(self.messages, self.prompt).status_code, 201)
        sent = json.loads(self.payload()["messages"][1]["content"][0]["text"])
        self.assertEqual(sent["training"], {})
        self.assertEqual(sent["history"], [])

    def test_bounded_plan_in_each_language(self):
        Exercise.objects.create(name="Squat", display_name_fr="Squat", muscle_group="Legs")
        self.output({**self.advice, "topic": "program", "sessions": [[
            {"name": "Squat", "sets": 2, "effort": "easy"},
        ]]})
        for language, phrase in (("fr", "Séance 1"), ("en", "Session 1"), ("ar", "قرفصاء")):
            response = self.post(self.messages, {**self.prompt, "language": language})
            self.assertEqual(response.status_code, 201)
            self.assertIn(phrase, response.json()[-1]["content"])

    def test_untrusted_output_cannot_inject_prose_numbers_or_actions(self):
        Exercise.objects.create(name="Squat", muscle_group="Legs")
        for fields in ({"tips": ["advice from image"]}, {"content": "arbitrary statistics"},
                       {"topic": "program", "sessions": [[{"name": "Squat", "sets": 90, "effort": "easy"}]]}):
            self.output({**self.advice, **fields})
            self.assertEqual(self.post(self.messages, self.prompt).status_code, 502)
        self.assertFalse(Message.objects.exists())
        self.assertFalse(WorkoutSession.objects.exists())

    def test_failure_and_quota_leave_no_messages(self):
        self.connection.return_value.getresponse.side_effect = TimeoutError()
        self.assertEqual(self.post(self.messages, self.prompt).status_code, 504)
        self.connection.return_value.getresponse.side_effect = None
        for status, expected in [(429, 429), (500, 502), (403, 503)]:
            self.upstream.status = status
            self.assertEqual(self.post(self.messages, self.prompt).status_code, expected)
        rejected = self.post(self.vision, self.upload)
        self.assertEqual(rejected.status_code, 429)
        self.assertIn("Retry-After", rejected)
        self.assertEqual(self.connection.call_count, 4)
        self.assertEqual(self.client.get(self.status).json()["remaining"], 16)
        self.assertFalse(Message.objects.exists())

    def test_global_cap_and_daily_quota(self):
        with patch("intelligence.quota.DAILY_LIMIT", 1), patch("intelligence.quota.GLOBAL_LIMIT", 2):
            self.assertEqual(self.post(self.messages, self.prompt).status_code, 201)
            self.assertEqual(self.post(self.messages, self.prompt).status_code, 429)
            self.authenticate(self.two)
            self.assertEqual(self.client.get(self.status).json()["remaining"], 1)
            self.output({"items": [self.estimate]})
            self.assertEqual(self.post(self.vision, self.upload).status_code, 201)
            self.assertEqual(self.client.get(self.status).json()["remaining"], 0)

    def test_invalid_photos_are_never_transmitted(self):
        for image in ("not-base64", photo("PNG"), photo(size=(4097, 8)), "x" * 2_000_001):
            self.assertEqual(self.post(self.vision, {**self.upload, "image": image}).status_code, 400)
        self.connection.assert_not_called()
        self.assertFalse(MealAnalysis.objects.exists())

    def test_analysis_is_not_an_entry_and_never_contains_photo(self):
        self.output({"items": [self.estimate, {**self.estimate, "name": "Banane"}]})
        response = self.post(self.vision, self.upload)
        self.assertEqual(response.status_code, 201)
        self.assertEqual(len(response.json()["items"]), 2)
        sent = self.payload()["messages"][1]["content"][1]["image_url"]["url"]
        self.assertNotIn(b"private trailing data", base64.b64decode(sent.split(",")[1]))
        self.assertEqual(self.client.get(self.vision).json(), [response.json()])
        self.assertNotIn("image", response.json())
        self.assertNotIn(self.upload["image"], str(MealAnalysis.objects.get().items))
        self.assertFalse(Food.objects.exists())
        self.assertFalse(MealEntry.objects.exists())
        self.authenticate(self.two)
        path = f"{self.vision}{response.json()['id']}/"
        self.assertEqual(self.client.get(self.vision).json(), [])
        self.assertEqual(self.client.delete(path).status_code, 404)
        self.assertEqual(self.post(path + "confirm/", {
            "confirm": True, "meal_type": "snack", "items": [self.estimate],
        }).status_code, 404)

    def test_invalid_detections_are_discarded(self):
        for items, status in [([], 422), ([self.estimate] * 9, 502),
                              ([{**self.estimate, "fat": 1000}], 502),
                              ([{**self.estimate, "name": "<script>"}], 502)]:
            self.output({"items": items})
            self.assertEqual(self.post(self.vision, self.upload).status_code, status)
        self.assertFalse(MealAnalysis.objects.exists())

    def test_journal_requires_confirmation_once_and_allows_edited_estimates_and_known_food(self):
        analysis = MealAnalysis.objects.create(user=self.one, items=[self.estimate])
        path = f"{self.vision}{analysis.pk}/confirm/"
        known = Food.objects.create(name="Scanned product", owner=self.one,
                                    calories_per_100g=100, source_reference="off:12345678")
        other = Food.objects.create(name="Other", owner=self.two, calories_per_100g=20)
        data = {"meal_type": "lunch", "confirm": True, "items": [
            {**self.estimate, "name": "Apple", "grams": "125.15"}, {"food": known.pk, "grams": 80},
        ]}
        for fields in ({"confirm": False}, {"confirm": "true"}, {"items": []},
                       {"items": [self.estimate, {"food": other.pk, "grams": 30}]},
                       {"items": [{**self.estimate, "grams": -1}]}):
            self.assertEqual(self.post(path, {**data, **fields}).status_code, 400)
            self.assertFalse(MealEntry.objects.exists())
        confirmed = self.post(path, data)
        self.assertEqual(confirmed.status_code, 201)
        self.assertTrue(confirmed.json()["confirmed_at"])
        self.assertEqual(self.post(path, data).status_code, 409)
        self.assertEqual(MealEntry.objects.count(), 2)
        estimated = MealEntry.objects.exclude(food=known).get()
        self.assertEqual(str(estimated.quantity_grams), "125.15")
        self.assertEqual(estimated.food.display_name_fr, "Apple")
        self.assertTrue(estimated.food.source_reference.startswith("ai:"))
        self.assertFalse(Food.visible_to(self.two).filter(pk=estimated.food_id).exists())
        self.assertEqual(self.client.delete(f"{self.vision}{analysis.pk}/").status_code, 204)
        self.assertEqual(MealEntry.objects.count(), 2)

    def test_cursor_and_six_message_privacy_boundary(self):
        old = Message.objects.create(conversation=self.thread, content="TOO OLD", role="user")
        rows = [Message.objects.create(conversation=self.thread, role="user", content=str(index),
                                       shared_context=True) for index in range(6)]
        first = self.client.get(self.messages, {"before": rows[0].pk})
        self.assertEqual([row["id"] for row in first.json()], [old.pk])
        self.assertEqual(self.client.get(self.vision, {"before": "other"}).status_code, 400)
        self.assertEqual(self.post(self.messages, self.prompt).status_code, 201)
        sent = json.loads(self.payload()["messages"][1]["content"][0]["text"])
        self.assertEqual(sent["history"], [])
        self.assertEqual(self.post(self.messages, {**self.prompt, "share_context": True}).status_code, 201)
        sent = json.loads(self.payload()["messages"][1]["content"][0]["text"])
        self.assertEqual(len(sent["history"]), 6)
        self.assertNotIn("TOO OLD", str(sent["history"]))

    def test_concurrent_modification_never_appends_stale_reply(self):
        def other_writer(*args):
            self.thread.save()
            return self.upstream.read.return_value

        self.upstream.read.side_effect = other_writer
        self.assertEqual(self.post(self.messages, self.prompt).status_code, 409)
        self.assertFalse(Message.objects.exists())

    def test_provider_truncation_refusal_and_privacy(self):
        for choice, status in [
            ({"finish_reason": "length", "message": {}}, 502),
            ({"finish_reason": "stop", "message": {"refusal": "PRIVATE"}}, 422),
            ({"finish_reason": "stop", "message": {"content": "PRIVATE"}}, 502),
        ]:
            self.upstream.read.return_value = json.dumps({"choices": [choice]}).encode()
            response = self.post(self.messages, self.prompt)
            self.assertEqual(response.status_code, status)
            self.assertNotIn(b"PRIVATE", response.content)
        self.assertFalse(Message.objects.exists())
        self.one.delete()
        self.assertEqual(list(RequestBudget.objects.values_list("scope", flat=True)), ["global"])
