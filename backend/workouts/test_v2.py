from datetime import timedelta

from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.utils import timezone
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from .models import Exercise, WorkoutSession, WorkoutSet


class WorkoutV2Tests(APITestCase):
    def authenticate(self, user):
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {RefreshToken.for_user(user).access_token}")

    def test_catalogue_seed_and_filters(self):
        owner = get_user_model().objects.create_user(username="workout-catalogue")
        self.authenticate(owner)
        existing = Exercise.objects.create(name="Squat", description="Existing", muscle_group="Legs", equipment="Bodyweight")
        call_command("seed_exercises", verbosity=0)
        call_command("seed_exercises", verbosity=0)
        self.assertEqual(Exercise.objects.count(), 39)
        arms = self.client.get("/api/workouts/exercises/?muscle_group=Arms").json()
        self.assertEqual({item["muscle_group"] for item in arms}, {"Biceps", "Triceps"})
        existing.refresh_from_db()
        self.assertEqual(existing.description, "Existing")
        result = self.client.get("/api/workouts/exercises/?search=squat&muscle_group=Legs&equipment=Bodyweight").json()
        self.assertEqual([item["id"] for item in result], [existing.pk])

    def test_exercise_history_uses_only_completed_sessions_of_owner(self):
        owner = get_user_model().objects.create_user(username="history-owner")
        other = get_user_model().objects.create_user(username="history-other")
        exercise = Exercise.objects.create(name="History squat", muscle_group="Legs")
        for account, completed in ((owner, True), (owner, False), (other, True)):
            session = WorkoutSession.objects.create(user=account, title="History")
            if completed:
                now = timezone.now()
                WorkoutSession.objects.filter(pk=session.pk).update(started_at=now-timedelta(minutes=5), ended_at=now, status="completed")
            WorkoutSet.objects.create(workout_session=session, exercise=exercise, set_number=1, reps=10, weight_kg="12.50")
        self.authenticate(owner)
        response = self.client.get(f"/api/workouts/exercises/{exercise.pk}/history/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.json()), 1)
        self.assertEqual(response.json()[0]["volume_kg"], 125)
        self.assertEqual(response.json()[0]["max_weight_kg"], 12.5)
