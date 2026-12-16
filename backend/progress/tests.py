from datetime import UTC, datetime, timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.db import IntegrityError, connection, transaction
from django.db.migrations.recorder import MigrationRecorder
from django.urls import reverse
from rest_framework.test import APIClient, APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from nutrition.models import Food, MealEntry

from .models import Goal


class GoalsTests(APITestCase):
    payload = {"daily_calorie_target": 2200, "weekly_workout_target": 4}

    @classmethod
    def setUpTestData(cls):
        User = get_user_model()
        cls.password = "test-only-goals-password"
        cls.owner = User.objects.create_user(username="progress-owner", password=cls.password)
        cls.other = User.objects.create_user(username="progress-other")

    def setUp(self):
        self.url = reverse("progress-goals")
        self.authenticate(self.owner)

    def authenticate(self, user):
        token = RefreshToken.for_user(user).access_token
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")

    def test_no_goals_returns_null_without_creating_a_row(self):
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"goal": None})
        self.assertFalse(Goal.objects.exists())

    def test_put_creates_goals_and_get_reads_persisted_values_after_login(self):
        response = self.client.put(self.url, self.payload, format="json")
        self.assertEqual(response.status_code, 201)
        goal = response.json()["goal"]
        self.assertEqual(set(goal), {*self.payload, "id", "created_at", "updated_at"})
        saved = Goal.objects.get(user=self.owner)
        self.assertEqual(saved.pk, goal["id"])
        self.assertEqual(saved.daily_calorie_target, 2200)
        self.assertEqual(saved.weekly_workout_target, 4)

        new_client = APIClient()
        login = new_client.post(
            reverse("token_obtain_pair"),
            {"username": self.owner.username, "password": self.password},
            format="json",
        )
        self.assertEqual(login.status_code, 200)
        new_client.credentials(HTTP_AUTHORIZATION=f"Bearer {login.json()['access']}")
        self.assertEqual(new_client.get(self.url).json(), {"goal": goal})

    def test_put_updates_existing_row_and_requires_both_fields(self):
        first = self.client.put(self.url, self.payload, format="json").json()["goal"]
        incomplete = self.client.put(self.url, {"daily_calorie_target": 2400}, format="json")
        self.assertEqual(incomplete.status_code, 400)

        updated = self.client.put(
            self.url, {"daily_calorie_target": 2400, "weekly_workout_target": 0}, format="json",
        )
        self.assertEqual(updated.status_code, 200)
        goal = updated.json()["goal"]
        self.assertEqual(goal["id"], first["id"])
        self.assertEqual(goal["created_at"], first["created_at"])
        self.assertGreater(goal["updated_at"], first["updated_at"])
        self.assertEqual(Goal.objects.count(), 1)
        self.assertEqual(Goal.objects.get(user=self.owner).daily_calorie_target, 2400)
        self.assertEqual(goal["weekly_workout_target"], 0)

    def test_patch_changes_only_sent_fields(self):
        self.client.put(self.url, self.payload, format="json")
        response = self.client.patch(self.url, {"weekly_workout_target": 6}, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["goal"]["daily_calorie_target"], 2200)
        self.assertEqual(Goal.objects.get(user=self.owner).weekly_workout_target, 6)

    def test_patch_requires_an_existing_goal_and_a_nonempty_update(self):
        response = self.client.patch(self.url, {"weekly_workout_target": 5}, format="json")
        self.assertEqual(response.status_code, 404)
        self.assertFalse(Goal.objects.exists())
        self.client.put(self.url, self.payload, format="json")
        self.assertEqual(self.client.patch(self.url, {}, format="json").status_code, 400)

    def test_rejects_invalid_target_values(self):
        cases = {
            "daily_calorie_target": [-1, 0, 499, 10001, 2200.0, 2200.5, None, "2200", True],
            "weekly_workout_target": [-1, 22, 3.5, None, "4", False],
        }
        self.client.put(self.url, self.payload, format="json")
        for field, invalid_values in cases.items():
            for value in invalid_values:
                with self.subTest(field=field, value=value):
                    response = self.client.put(self.url, {**self.payload, field: value}, format="json")
                    self.assertEqual(response.status_code, 400)
                    self.assertIn(field, response.json())
                    response = self.client.patch(self.url, {field: value}, format="json")
                    self.assertEqual(response.status_code, 400)
        goal = Goal.objects.get(user=self.owner)
        self.assertEqual(goal.daily_calorie_target, 2200)
        self.assertEqual(goal.weekly_workout_target, 4)

    def test_accepts_inclusive_bounds(self):
        for calories, workouts in [(500, 0), (10000, 21)]:
            response = self.client.put(
                self.url,
                {"daily_calorie_target": calories, "weekly_workout_target": workouts},
                format="json",
            )
            self.assertIn(response.status_code, (200, 201))
            self.assertEqual(response.json()["goal"]["daily_calorie_target"], calories)
            self.assertEqual(response.json()["goal"]["weekly_workout_target"], workouts)

    def test_anonymous_and_session_only_requests_require_jwt(self):
        self.client.credentials()
        for method in ("get", "put", "patch"):
            response = getattr(self.client, method)(self.url)
            self.assertEqual(response.status_code, 401)
        self.client.force_login(self.owner)
        self.assertEqual(self.client.get(self.url).status_code, 401)

    def test_rejects_expired_access_token(self):
        token = RefreshToken.for_user(self.owner).access_token
        token.set_exp(lifetime=timedelta(minutes=-10))
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
        self.assertEqual(self.client.get(self.url).status_code, 401)

    def test_other_account_cannot_read_or_change_owners_goals(self):
        created = self.client.put(self.url, self.payload, format="json").json()
        self.authenticate(self.other)
        self.assertEqual(self.client.get(self.url, {"user_id": self.owner.pk}).json(), {"goal": None})
        for field in ("id", "user", "user_id"):
            with self.subTest(field=field):
                response = self.client.put(
                    self.url, {**self.payload, field: self.owner.pk}, format="json",
                )
                self.assertEqual(response.status_code, 400)
                self.assertIn(field, response.json())
        response = self.client.put(
            self.url, {"daily_calorie_target": 2100, "weekly_workout_target": 2}, format="json",
        )
        self.assertEqual(response.status_code, 201)
        self.assertNotEqual(response.json()["goal"]["id"], created["goal"]["id"])
        self.assertEqual(
            self.client.patch(self.url, {"user_id": self.owner.pk}, format="json").status_code, 400,
        )
        self.authenticate(self.owner)
        self.assertEqual(self.client.get(self.url).json(), created)

    def test_migration_installs_unique_owner_and_target_constraints(self):
        self.assertEqual(connection.vendor, "postgresql")
        self.assertIn(("progress", "0001_personal_goals"), MigrationRecorder(connection).applied_migrations())
        Goal.objects.create(user=self.owner, **self.payload)
        for user, payload in [
            (self.owner, self.payload),
            (self.other, {**self.payload, "daily_calorie_target": 499}),
            (self.other, {**self.payload, "weekly_workout_target": 22}),
        ]:
            with self.subTest(user=user, payload=payload):
                with self.assertRaises(IntegrityError), transaction.atomic():
                    Goal.objects.create(user=user, **payload)

    def test_existing_nutrition_summary_still_returns_only_own_daily_totals(self):
        self.client.put(self.url, self.payload, format="json")
        food = Food.objects.create(
            name="Progress test food", calories_per_100g=Decimal("120"),
            protein_per_100g=Decimal("10"), carbs_per_100g=Decimal("20"),
            fat_per_100g=Decimal("2"),
        )
        for user in (self.owner, self.other):
            MealEntry.objects.create(
                user=user, food=food, meal_type=MealEntry.MealType.LUNCH,
                quantity_grams=Decimal("150"), consumed_at=datetime(2026, 12, 16, tzinfo=UTC),
            )
        url = "/api/nutrition/summary/"
        response = self.client.get(url, {"date": "2026-12-16"})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {
            "date": "2026-12-16", "entries_count": 1,
            "totals": {"calories": 180, "protein": 15, "carbs": 30, "fat": 3},
        })
        self.assertEqual(self.client.get(url, {"date": "2026-12-15"}).json()["entries_count"], 0)
