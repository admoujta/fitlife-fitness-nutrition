from datetime import datetime, timedelta, timezone as utc
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.test import SimpleTestCase
from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APIClient, APITestCase
from rest_framework_simplejwt.tokens import AccessToken

from .models import Food, MealEntry
from .nutrition_calculations import nutrition_for_quantity


class CalculationTests(SimpleTestCase):
    def test_150g_at_120_kcal_per_100g(self):
        self.assertEqual(nutrition_for_quantity(120, 150), Decimal("180.00"))

    def test_round_half_up(self):
        for per_100g, portion, expected in (
            ("1", "1.50", "0.02"),
            ("3", "1.50", "0.05"),
            ("1", "1.49", "0.01"),
            ("0.10", "5.00", "0.01"),
            ("999999.99", "100000", "999999990.00"),
        ):
            with self.subTest(portion=portion, per_100g=per_100g):
                self.assertEqual(nutrition_for_quantity(per_100g, portion), Decimal(expected))


class NutritionPermissionAndApiTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        credentials = {"username": "nutrition_tester", "password": "Only-A-Test-Account123!"}
        cls.user = get_user_model().objects.create_user(**credentials)
        cls.other = get_user_model().objects.create_user(username="other_nutrition_tester")
        cls.food = Food.objects.create(
            name="Test food", calories_per_100g=120, protein_per_100g=10,
            carbs_per_100g=20, fat_per_100g=3,
        )
        login = APIClient().post(reverse("token_obtain_pair"), credentials, format="json")
        assert login.status_code == status.HTTP_200_OK
        cls.access = login.json()["access"]

    def setUp(self):
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.access}")
        self.entries = reverse("nutrition:entry-list-create")
        self.summary = reverse("nutrition:daily-summary")
        self.foods = reverse("nutrition:food-list")

    def make_entry(self, user, quantity=100, consumed_at=None):
        return MealEntry.objects.create(
            user=user, food=self.food, meal_type=MealEntry.MealType.BREAKFAST,
            quantity_grams=quantity, consumed_at=consumed_at or timezone.now(),
        )

    def post_entry(self, **overrides):
        return self.client.post(self.entries, {
            "food": self.food.pk, "meal_type": "lunch", "quantity_grams": "150",
            **overrides,
        }, format="json")

    def test_create_entry_returns_calculated_macros(self):
        response = self.post_entry()
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.headers["Content-Type"], "application/json")
        data = response.json()
        self.assertEqual(data["quantity_grams"], "150.00")
        expected = {
            "calories": Decimal("180.00"),
            "protein": Decimal("15.00"),
            "carbs": Decimal("30.00"),
            "fat": Decimal("4.50"),
        }
        for key, value in expected.items():
            with self.subTest(macro=key):
                self.assertIsInstance(response.data[key], Decimal)
                self.assertEqual(response.data[key], value)
                self.assertEqual(data[key], float(value))
        entry = MealEntry.objects.get(pk=data["id"])
        self.assertEqual(entry.quantity_grams, Decimal("150.00"))
        self.assertEqual(entry.user_id, self.user.pk)
        self.assertEqual(entry.meal_type, MealEntry.MealType.LUNCH)

    def test_negative_quantity_rejected(self):
        response = self.post_entry(quantity_grams="-5")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("quantity_grams", response.json())

    def test_zero_quantity_rejected(self):
        self.assertEqual(self.post_entry(quantity_grams="0").status_code, status.HTTP_400_BAD_REQUEST)

    def test_portion_limits(self):
        for value in ("0.01", "100000"):
            with self.subTest(value=value):
                self.assertEqual(self.post_entry(quantity_grams=value).status_code, status.HTTP_201_CREATED)
        for value in ("0.001", "100000.01", "1000000", "NaN"):
            with self.subTest(value=value):
                response = self.post_entry(quantity_grams=value)
                self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
                self.assertIn("quantity_grams", response.json())
        self.assertEqual(MealEntry.objects.filter(user=self.user).count(), 2)

    def test_rejects_invalid_meal_type_and_consumed_at(self):
        for patch in ({"meal_type": "brunch"}, {"consumed_at": "2026-02-30T09:00:00Z"}):
            with self.subTest(patch=patch):
                response = self.post_entry(**patch)
                self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
                self.assertIn(next(iter(patch)), response.json())

    def test_food_catalogue_and_search(self):
        Food.objects.create(name="Oats", calories_per_100g=380)
        self.assertEqual([food["name"] for food in self.client.get(self.foods).json()], [
            "Oats", "Test food",
        ])
        result = self.client.get(self.foods, {"search": " TEST "}).json()
        self.assertEqual(result, [{
            "id": self.food.pk, "name": "Test food", "calories_per_100g": "120.00",
            "display_name_fr": "", "source_reference": "",
            "protein_per_100g": "10.00", "carbs_per_100g": "20.00", "fat_per_100g": "3.00",
        }])
        self.assertEqual(self.client.get(self.foods, {"search": "missing"}).json(), [])
        detail = reverse("nutrition:food-detail", args=[self.food.pk])
        self.assertEqual(self.client.get(detail).json(), result[0])
        missing = reverse("nutrition:food-detail", args=[self.food.pk + 1000])
        self.assertEqual(self.client.get(missing).status_code, status.HTTP_404_NOT_FOUND)

    def test_empty_catalogue_and_journal(self):
        Food.objects.all().delete()
        self.assertEqual(self.client.get(self.foods).json(), [])
        self.assertEqual(self.client.get(self.entries).json(), [])
        self.assertEqual(self.client.get(self.summary).json(), {
            "date": timezone.localdate().isoformat(),
            "entries_count": 0,
            "totals": dict.fromkeys(("calories", "protein", "carbs", "fat"), 0.0),
        })

    def test_cannot_list_other_users_entries(self):
        self.make_entry(self.other)
        response = self.client.get(self.entries)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.json(), [])

    def test_cannot_access_or_change_other_users_entries(self):
        entry = self.make_entry(self.other)
        url = reverse("nutrition:entry-detail", args=[entry.pk])
        for method in ("get", "patch", "delete"):
            with self.subTest(method=method):
                if method == "patch":
                    response = self.client.patch(url, {"quantity_grams": "200"}, format="json")
                else:
                    response = getattr(self.client, method)(url)
                self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        entry.refresh_from_db()
        self.assertEqual(entry.quantity_grams, Decimal("100.00"))

    def test_retrieve_update_and_delete_own_entry(self):
        timestamp = "2026-12-15T00:05:00Z"
        created = self.post_entry(consumed_at=timestamp).json()
        self.assertEqual(created["consumed_at"], timestamp)
        url = reverse("nutrition:entry-detail", args=[created["id"]])
        self.assertEqual(self.client.get(url).json(), created)
        response = self.client.patch(url, {
            "quantity_grams": "50", "meal_type": "snack",
        }, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertEqual(data["meal_type"], "snack")
        self.assertEqual(data["consumed_at"], timestamp)
        self.assertEqual(
            [data[key] for key in ("calories", "protein", "carbs", "fat")],
            [60.0, 5.0, 10.0, 1.5],
        )
        self.assertEqual(MealEntry.objects.get(pk=created["id"]).quantity_grams, Decimal("50"))
        self.assertEqual(self.client.delete(url).status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(MealEntry.objects.filter(pk=created["id"]).exists())

    def test_summary_counts_only_current_user(self):
        entry = self.make_entry(self.user)
        self.make_entry(self.other, consumed_at=entry.consumed_at)
        day = timezone.localdate(entry.consumed_at).isoformat()
        response = self.client.get(self.summary, {"date": day})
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

    def test_day_boundaries_and_rounded_totals(self):
        day = datetime(2026, 12, 15, tzinfo=utc.utc)
        self.make_entry(self.user, quantity=100, consumed_at=day - timedelta(seconds=1))
        self.make_entry(self.user, quantity=100, consumed_at=day + timedelta(days=1))
        entries = [
            self.make_entry(self.user, quantity=Decimal("1.50"), consumed_at=day),
            self.make_entry(self.user, quantity=Decimal("0.20"), consumed_at=day + timedelta(hours=23)),
        ]
        query = {"date": day.date().isoformat()}
        journal = self.client.get(self.entries, query).json()
        self.assertEqual([entry["id"] for entry in journal], [entry.pk for entry in reversed(entries)])
        self.assertEqual(journal[1]["fat"], 0.05)
        summary = self.client.get(self.summary, query).json()
        self.assertEqual(summary["entries_count"], 2)
        self.assertEqual(summary["totals"], {
            "calories": 2.04, "protein": 0.17, "carbs": 0.34, "fat": 0.06,
        })

    def test_invalid_and_impossible_query_dates_return_json_errors(self):
        for route in (self.entries, self.summary):
            for value in ("bad-date", "2026-02-30"):
                with self.subTest(route=route, value=value):
                    response = self.client.get(route, {"date": value})
                    self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
                    self.assertIn("date", response.json())

    def test_nutrition_requires_a_valid_access_token(self):
        expired = AccessToken.for_user(self.user)
        expired.set_exp(from_time=timezone.now() - timedelta(hours=1))
        for headers, expected in (
            ({}, status.HTTP_401_UNAUTHORIZED),
            ({"HTTP_AUTHORIZATION": f"Bearer {expired}"}, status.HTTP_401_UNAUTHORIZED),
            ({"HTTP_AUTHORIZATION": f"Bearer {self.access}"}, status.HTTP_200_OK),
        ):
            with self.subTest(expected=expected):
                for route in (self.foods, self.entries, self.summary):
                    response = APIClient().get(route, **headers)
                    self.assertEqual(response.status_code, expected)
                    if expected == status.HTTP_401_UNAUTHORIZED:
                        self.assertTrue(response.headers["WWW-Authenticate"].startswith("Bearer "))
