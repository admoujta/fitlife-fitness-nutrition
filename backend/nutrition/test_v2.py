from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.utils import timezone
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from .models import Food, MealEntry


class CatalogueV2Tests(APITestCase):
    def setUp(self):
        self.owner = get_user_model().objects.create_user(username="catalogue-owner")
        self.other = get_user_model().objects.create_user(username="catalogue-other")

    def authenticate(self, account):
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {RefreshToken.for_user(account).access_token}")

    def test_seed_is_idempotent_and_keeps_values(self):
        existing = Food.objects.create(name="Banana, raw", calories_per_100g=91)
        call_command("seed_reference_foods", verbosity=0)
        call_command("seed_reference_foods", verbosity=0)
        existing.refresh_from_db()
        self.assertEqual(Food.objects.count(), 67)
        self.assertEqual(existing.calories_per_100g, 91)
        self.assertEqual(existing.display_name_fr, "Banane crue")
        self.authenticate(self.owner)
        self.assertEqual(self.client.get("/api/nutrition/foods/?search=banane").json()[0]["id"], existing.pk)

    def test_recent_and_favorites_are_personal_and_idempotent(self):
        food = Food.objects.create(name="Favorite", calories_per_100g=123)
        MealEntry.objects.create(user=self.owner, food=food, quantity_grams=100, meal_type="lunch", consumed_at=timezone.now())
        self.authenticate(self.owner)
        self.assertEqual(self.client.get("/api/nutrition/foods/recent/").json()[0]["id"], food.pk)
        url = f"/api/nutrition/foods/{food.pk}/favorite/"
        self.assertEqual(self.client.put(url).status_code, 200)
        self.assertEqual(self.client.put(url).status_code, 200)
        self.assertEqual(len(self.client.get("/api/nutrition/foods/favorites/").json()), 1)
        self.authenticate(self.other)
        self.assertEqual(self.client.get("/api/nutrition/foods/recent/").json(), [])
        self.assertEqual(self.client.get("/api/nutrition/foods/favorites/").json(), [])
        self.client.delete(url)
        self.authenticate(self.owner)
        self.assertEqual(len(self.client.get("/api/nutrition/foods/favorites/").json()), 1)
        self.assertEqual(self.client.delete(url).status_code, 204)
