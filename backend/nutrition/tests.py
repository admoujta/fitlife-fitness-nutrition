from decimal import Decimal
from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase
from .models import Food, MealEntry
from .nutrition_calculations import nutrition_for_quantity


class CalculationTests(APITestCase):
    def test_150g_at_120_kcal_per_100g(self):
        self.assertEqual(nutrition_for_quantity(120, 150), Decimal("180.00"))

    def test_round_half_up(self):
        self.assertEqual(nutrition_for_quantity(1, 1.5), Decimal("0.02"))


class NutritionPermissionAndApiTests(APITestCase):
    def setUp(self):
        User = get_user_model()
        self.user = User.objects.create_user(username="member1", password="test-password-123")
        self.other = User.objects.create_user(username="member2", password="test-password-123")
        self.food = Food.objects.create(
            name="Test food", calories_per_100g=120, protein_per_100g=10,
            carbs_per_100g=20, fat_per_100g=3
        )
        self.client.force_authenticate(self.user)

    def make_entry(self, user, consumed_at=None):
        return MealEntry.objects.create(
            user=user, food=self.food, meal_type="breakfast",
            quantity_grams=100, consumed_at=consumed_at or timezone.now()
        )

    def test_create_entry_returns_calculated_macros(self):
        response = self.client.post("/api/nutrition/entries/", {
            "food": self.food.id, "meal_type": "lunch", "quantity_grams": "150"
        }, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.headers["Content-Type"], "application/json")
        expected = {
            "calories": Decimal("180.00"),
            "protein": Decimal("15.00"),
            "carbs": Decimal("30.00"),
            "fat": Decimal("4.50"),
        }
        rendered = response.json()
        for key, value in expected.items():
            with self.subTest(macro=key):
                self.assertIsInstance(response.data[key], Decimal)
                self.assertEqual(response.data[key], value)
                self.assertEqual(rendered[key], float(value))
        self.assertEqual(rendered["quantity_grams"], "150.00")

    def test_negative_quantity_rejected(self):
        response = self.client.post("/api/nutrition/entries/", {
            "food": self.food.id, "meal_type": "lunch", "quantity_grams": "-5"
        }, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_zero_quantity_rejected(self):
        response = self.client.post("/api/nutrition/entries/", {
            "food": self.food.id, "meal_type": "lunch", "quantity_grams": "0"
        }, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_cannot_list_other_users_entries(self):
        self.make_entry(self.other)
        response = self.client.get("/api/nutrition/entries/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 0)

    def test_cannot_edit_other_users_entry(self):
        entry = self.make_entry(self.other)
        response = self.client.patch(f"/api/nutrition/entries/{entry.id}/", {"quantity_grams": "200"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_cannot_delete_other_users_entry(self):
        entry = self.make_entry(self.other)
        response = self.client.delete(f"/api/nutrition/entries/{entry.id}/")
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_summary_counts_only_current_user(self):
        entry = self.make_entry(self.user)
        self.make_entry(self.other, consumed_at=entry.consumed_at)
        day = timezone.localdate(entry.consumed_at).isoformat()
        response = self.client.get("/api/nutrition/summary/", {"date": day})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["entries_count"], 1)
        expected = {
            "calories": Decimal("120.00"),
            "protein": Decimal("10.00"),
            "carbs": Decimal("20.00"),
            "fat": Decimal("3.00"),
        }
        self.assertEqual(response.data["totals"], expected)
        self.assertTrue(all(isinstance(total, Decimal) for total in response.data["totals"].values()))
        self.assertEqual(response.json(), {
            "date": day,
            "entries_count": 1,
            "totals": {key: float(value) for key, value in expected.items()},
        })
