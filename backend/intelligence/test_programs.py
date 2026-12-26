import base64
import os
from datetime import timedelta
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.utils import timezone
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from workouts.models import Exercise, WorkoutSession
from .models import Conversation, Message
from .providers import PaidGemini
from .tests import photo


class PersonalCoachTests(APITestCase):
    programs = "/api/ai/programs/"
    question = dict(consent=True, google_paid=True, language="ar", content="تمرين منزلي",
                    plan={"days": 1, "equipment": "bodyweight"})

    def setUp(self):
        self.enterContext(patch.dict(os.environ, FITLIFE_AI_PROVIDER="gemini_paid", FITLIFE_AI_KEY="",
                                    FITLIFE_GEMINI_PAID_APPROVED="yes", FITLIFE_GEMINI_PAID_KEY="x"*40))
        self.generate = self.enterContext(patch.object(PaidGemini, "generate"))
        self.generate.return_value = {
            "topic": "program", "tips": [], "follow_up": "none", "reply": "تدرج في التمرين",
            "suggestions": ["متى أستريح؟"],
            "sessions": [[{"name": "Squat", "sets": 1, "effort": "easy"}]],
        }
        self.owner = get_user_model().objects.create_user("adult")
        self.other = get_user_model().objects.create_user("other")
        self.owner.groups.add(Group.objects.create(name="fitlife-gemini-adults"))
        self.connect(self.owner)
        thread = Conversation.objects.create(user=self.owner, title="Private")
        Message.objects.create(conversation=thread, role="user", recipient="openai", content="private")
        self.url = f"/api/ai/conversations/{thread.id}/messages/"
        Exercise.objects.create(name="Squat", equipment="Bodyweight")
        Exercise.objects.create(name="Bench Press", equipment="Barbell")

    def connect(self, user):
        self.client.credentials(HTTP_AUTHORIZATION="Bearer " + str(RefreshToken.for_user(user).access_token))

    def post(self, url, data):
        return self.client.post(url, data, format="json")

    def test_fail_closed_for_permission_key_provider_and_consent(self):
        for config in [{"FITLIFE_GEMINI_PAID_APPROVED": "no"}, {"FITLIFE_GEMINI_PAID_KEY": ""},
                       {"FITLIFE_AI_KEY": "x"*40}]:
            with patch.dict(os.environ, config):
                self.assertEqual(self.post(self.url, self.question).status_code, 503)
        for change in ({"google_paid": False}, {"consent": False}, {"google_paid": 1}, {"google_demo": True}):
            self.assertEqual(self.post(self.url, self.question | change).status_code, 400)
        self.owner.groups.clear()
        self.assertFalse(self.client.get("/api/ai/status/").json()["configured"])
        self.assertEqual(self.post(self.url, self.question).status_code, 503)
        self.generate.assert_not_called()

    def test_private_plan_date_validation_idempotent_start_and_preservation(self):
        result = self.post(self.url, self.question)
        self.assertEqual(result.status_code, 201)
        message = result.json()[-1]
        self.assertEqual(message["suggestions"], ["متى أستريح؟"])
        data = self.generate.call_args.kwargs["data"]
        self.assertEqual((data["training"], data["history"]), ({}, []))
        self.assertEqual(list(data["catalog"]), ["Squat"])
        today = timezone.localdate()
        payload = {"confirm": True, "message": message["id"], "dates": [str(today)]}
        for changes in [{"confirm": False}, {"dates": [str(today - timedelta(days=2))]},
                        {"dates": [str(today)]*2}, {"sessions": ["fake"]}]:
            self.assertEqual(self.post(self.programs, payload | changes).status_code, 400)
        created = self.post(self.programs, payload)
        self.assertEqual(created.status_code, 201)
        self.assertEqual(self.post(self.programs, payload).status_code, 409)
        plan = created.json()
        self.assertEqual(self.client.get(self.url).json()[-1]["program_id"], plan["id"])
        self.assertFalse(WorkoutSession.objects.exists())
        start = f'/api/ai/sessions/{plan["sessions"][0]["id"]}/start/'
        delete = self.programs + str(plan["id"]) + "/"
        self.connect(self.other)
        self.assertEqual(self.client.get(self.programs).json(), [])
        self.assertEqual(self.post(self.programs, payload).status_code, 404)
        self.assertEqual(self.post(start, {"confirm": True}).status_code, 404)
        self.assertEqual(self.client.delete(delete).status_code, 404)
        self.connect(self.owner)
        self.assertEqual(self.post(start, {"confirm": False}).status_code, 400)
        for code in [201, 200]:
            self.assertEqual(self.post(start, {"confirm": True}).status_code, code)
        self.assertEqual(self.client.delete(delete).status_code, 204)
        workout = WorkoutSession.objects.get()
        self.assertEqual(workout.notes, message["sessions"][0])
        self.assertFalse(workout.sets.exists())

    def test_invalid_model_text_is_never_saved(self):
        self.generate.return_value["reply"] = "Go to https://example.org"
        self.assertEqual(self.post(self.url, self.question).status_code, 502)
        self.assertEqual(Message.objects.count(), 1)

    def test_photo_consent_and_reencoding(self):
        url = "/api/ai/vision/"
        payload = dict(language="en", image=photo(), consent=True)
        self.assertEqual(self.post(url, payload).status_code, 400)
        payload["google_paid"] = True
        self.assertEqual(self.post(url, payload | {"image": photo("TIFF")}).status_code, 400)
        self.generate.assert_not_called()
        item = dict(name="Beans", calories=80, grams=30, fat=1, protein=5, carbs=10, confidence="low")
        self.generate.return_value = {"items": [item, item | {"name": "Bread"}]}
        result = self.post(url, payload)
        self.assertEqual(result.status_code, 201)
        self.assertEqual(len(result.json()["items"]), 2)
        self.assertNotIn(b"private trailing data", base64.b64decode(self.generate.call_args.kwargs["image"]))
