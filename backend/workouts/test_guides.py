from django.contrib.auth import get_user_model
from django.core.management import call_command
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from .models import Exercise, ExerciseFavorite, ExerciseGuide


class ExerciseGuideTests(APITestCase):
    base = "/api/workouts/exercises/"

    @classmethod
    def setUpTestData(cls):
        cls.owner = get_user_model().objects.create_user(username="favorite-owner")
        cls.other = get_user_model().objects.create_user(username="favorite-other")
        cls.custom = Exercise.objects.create(name="Custom", description="Legacy", muscle_group="Core")
        call_command("seed_exercises", verbosity=0)
        cls.curl = Exercise.objects.get(name="Biceps Curl")
        cls.url = f"{cls.base}{cls.curl.pk}/"

    def authenticate(self, user):
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {RefreshToken.for_user(user).access_token}")

    def test_seed_preserves_previous_entries_and_attaches_guides(self):
        self.authenticate(self.owner)
        call_command("seed_exercises", verbosity=0)
        self.assertEqual(ExerciseGuide.objects.count(), 39)
        response = self.client.get(self.base).json()
        self.assertEqual(len(response), 40)
        legacy = next(row for row in response if row["id"] == self.custom.id)
        self.assertIsNone(legacy["guide"])
        self.assertEqual(legacy["description"], "Legacy")
        for row in response:
            if row["id"] != self.custom.id:
                self.assertIn(row["guide"]["difficulty"], ExerciseGuide.Level.values)
                self.assertTrue(row["guide"]["mistake_fr"])
        self.assertEqual(self.client.get(self.url).json()["guide"]["motion"], "curl")

    def test_favorite_requires_jwt_and_rejects_owner_injection(self):
        url = self.url + "favorite/"
        self.assertEqual(self.client.put(url).status_code, 401)
        self.assertEqual(self.client.delete(url).status_code, 401)
        self.authenticate(self.owner)
        self.assertEqual(self.client.put(url, {"user_id": self.other.pk}, format="json").status_code, 400)
        self.assertEqual(self.client.put(self.base + "987654/favorite/", {}, format="json").status_code, 404)
        self.assertFalse(ExerciseFavorite.objects.exists())

    def test_favorites_are_isolated_and_idempotent(self):
        url = self.url + "favorite/"
        self.authenticate(self.owner)
        for _ in range(2):
            self.assertTrue(self.client.put(url, {}, format="json").json()["is_favorite"])
        self.assertEqual(ExerciseFavorite.objects.count(), 1)
        self.authenticate(self.other)
        self.assertFalse(self.client.get(self.url).json()["is_favorite"])
        self.assertFalse(any(row["is_favorite"] for row in self.client.get(self.base).json()))
        self.assertEqual(self.client.delete(url).status_code, 204)
        self.authenticate(self.owner)
        self.assertTrue(self.client.get(self.url).json()["is_favorite"])
        for _ in range(2):
            self.assertEqual(self.client.delete(url).status_code, 204)
        self.assertFalse(ExerciseFavorite.objects.exists())
