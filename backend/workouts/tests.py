from datetime import datetime, timezone

from django.contrib.auth import get_user_model
from django.test import override_settings
from rest_framework.test import APITestCase
from unittest.mock import patch

from .models import Exercise, WorkoutSession, WorkoutSet


class WorkoutApiTests(APITestCase):
    def setUp(self):
        User = get_user_model()
        self.owner = User.objects.create_user(username="workout-owner", password="safe-test-password")
        self.other = User.objects.create_user(username="workout-other", password="safe-test-password")
        self.exercise = Exercise.objects.create(name="Test Squat", muscle_group="Legs")
        self.session = WorkoutSession.objects.create(user=self.owner, title="Leg day")

    def auth(self, user):
        self.client.force_authenticate(user=user)

    def test_workout_routes_require_authentication(self):
        response = self.client.get("/api/workouts/sessions/")
        self.assertEqual(response.status_code, 401)

    def test_session_creation_assigns_owner_and_paginates(self):
        self.auth(self.owner)
        response = self.client.post("/api/workouts/sessions/", {"title": "Push"}, format="json")
        self.assertEqual(response.status_code, 201)
        self.assertEqual(WorkoutSession.objects.get(pk=response.data["id"]).user, self.owner)
        self.assertEqual(self.client.get("/api/workouts/sessions/").data["count"], 2)

    def test_owner_isolation_and_reserved_owner_rejection(self):
        self.auth(self.other)
        self.assertEqual(self.client.get(f"/api/workouts/sessions/{self.session.pk}/").status_code, 404)
        response = self.client.post("/api/workouts/sessions/", {"title": "Forged", "user": self.owner.pk}, format="json")
        self.assertEqual(response.status_code, 400)

    def test_catalog_search_and_muscle_filter(self):
        self.auth(self.owner)
        response = self.client.get("/api/workouts/exercises/?search=squ&muscle_group=legs")
        self.assertEqual(response.status_code, 200)
        self.assertEqual([item["id"] for item in response.data], [self.exercise.pk])

    def test_sets_validate_measurement_enforce_uniqueness_and_are_isolated(self):
        self.auth(self.owner)
        url = f"/api/workouts/sessions/{self.session.pk}/sets/"
        response = self.client.post(url, {"exercise": self.exercise.pk, "set_number": 1, "reps": None, "duration_seconds": None}, format="json")
        self.assertEqual(response.status_code, 400)
        response = self.client.post(url, {"exercise": self.exercise.pk, "set_number": 1, "reps": 8, "weight_kg": "12.50"}, format="json")
        self.assertEqual(response.status_code, 201)
        duplicate = self.client.post(url, {"exercise": self.exercise.pk, "set_number": 1, "reps": 9}, format="json")
        self.assertEqual(duplicate.status_code, 400)
        set_id = response.data["id"]
        self.auth(self.other)
        self.assertEqual(self.client.patch(f"/api/workouts/sets/{set_id}/", {"reps": 9}, format="json").status_code, 404)

    @override_settings(TIME_ZONE="UTC", USE_TZ=True)
    def test_summary_uses_ended_at_and_returns_latest_session(self):
        self.auth(self.owner)
        now = datetime(2026, 12, 16, 12, tzinfo=timezone.utc)
        session = WorkoutSession.objects.create(user=self.owner, title="Late finish")
        WorkoutSession.objects.filter(pk=session.pk).update(
            started_at=datetime(2026, 12, 14, 23, 50, tzinfo=timezone.utc),
            ended_at=datetime(2026, 12, 15, 0, 20, tzinfo=timezone.utc),
            status=WorkoutSession.Status.COMPLETED,
        )
        with patch("workouts.views.timezone.now", return_value=now):
            response = self.client.get("/api/workouts/summary/?period=week")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["week_start"], "2026-12-14")
        self.assertEqual(response.data["completed_sessions"], 1)
        self.assertEqual(response.data["total_duration_minutes"], 30)
        self.assertEqual(response.data["last_session"]["id"], session.pk)
        self.assertEqual(WorkoutSession.objects.get(pk=session.pk).status, "completed")


class WorkoutModelTests(APITestCase):
    def test_set_requires_effort_measurement_at_database_level(self):
        User = get_user_model()
        user = User.objects.create_user(username="model-user", password="safe-test-password")
        session = WorkoutSession.objects.create(user=user, title="Test")
        exercise = Exercise.objects.create(name="Test plank", muscle_group="Core")
        with self.assertRaises(Exception):
            WorkoutSet.objects.create(workout_session=session, exercise=exercise, set_number=1)
