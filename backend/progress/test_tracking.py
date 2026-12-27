from datetime import timedelta

from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from nutrition.models import Food, MealEntry
from workouts.models import WorkoutSession
from .models import Goal, WaterEntry, WeightEntry


class TrackingTests(APITestCase):
    def setUp(self):
        self.owner = get_user_model().objects.create_user(username="tracking-owner")
        self.other = get_user_model().objects.create_user(username="tracking-other")
        self.today = timezone.localdate()
        self.authenticate(self.owner)

    def authenticate(self, user):
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {RefreshToken.for_user(user).access_token}")

    def test_targets_validate_and_keep_new_fields_separate_from_goals(self):
        url = "/api/progress/targets/"
        self.assertEqual(self.client.get(url).json(), {"daily_water_target_ml": None, "target_weight_kg": None})
        self.assertEqual(self.client.patch(url, {"daily_water_target_ml": 0}, format="json").status_code, 400)
        self.assertEqual(self.client.patch(url, {"user": self.other.pk}, format="json").status_code, 400)
        self.assertEqual(self.client.patch(url, {"daily_water_target_ml": 2000, "target_weight_kg": "65.50"}, format="json").status_code, 200)
        self.authenticate(self.other)
        self.assertEqual(self.client.get(url).json(), {"daily_water_target_ml": None, "target_weight_kg": None})

    def test_water_crud_and_owner_isolation(self):
        url = "/api/progress/water/"
        payload = {"date": str(self.today), "amount_ml": 250}
        self.assertEqual(self.client.post(url, {**payload, "amount_ml": -2}, format="json").status_code, 400)
        created = self.client.post(url, payload, format="json")
        self.assertEqual(created.status_code, 201)
        detail = f"{url}{created.json()['id']}/"
        self.assertEqual(self.client.patch(detail, {"amount_ml": 500}, format="json").status_code, 200)
        self.authenticate(self.other)
        self.assertEqual(self.client.get(url).json(), [])
        self.assertEqual(self.client.delete(detail).status_code, 404)
        self.authenticate(self.owner)
        self.assertEqual(self.client.delete(detail).status_code, 204)

    def test_weight_date_unique_and_permission(self):
        url = "/api/progress/weight/"
        payload = {"date": str(self.today), "weight_kg": "70.20"}
        created = self.client.post(url, payload, format="json")
        self.assertEqual(created.status_code, 201)
        self.assertEqual(self.client.post(url, payload, format="json").status_code, 400)
        self.assertEqual(self.client.post(url, {**payload, "date": str(self.today + timedelta(days=1))}, format="json").status_code, 400)
        detail = f"{url}{created.json()['id']}/"
        self.assertEqual(self.client.patch(detail, {"weight_kg": "71.00"}, format="json").status_code, 200)
        self.authenticate(self.other)
        self.assertEqual(self.client.get(url).json(), [])
        self.assertEqual(self.client.patch(detail, {"weight_kg": "50.00"}, format="json").status_code, 404)
        self.authenticate(self.owner)
        self.assertEqual(self.client.delete(detail).status_code, 204)

    def test_analytics_missing_vs_zero_previous_period_and_ownership(self):
        now = timezone.now()
        food = Food.objects.create(name="Analytics food", calories_per_100g=120, protein_per_100g=12)
        zero = Food.objects.create(name="Analytics water", calories_per_100g=0)
        for owner, offset, grams, item in [
            (self.owner, 0, 150, food), (self.owner, 1, 100, zero),
            (self.owner, 7, 100, food), (self.other, 0, 500, food),
        ]:
            MealEntry.objects.create(user=owner, food=item, quantity_grams=grams, meal_type="lunch", consumed_at=now-timedelta(days=offset))
        session = WorkoutSession.objects.create(user=self.owner, title="Completed")
        WorkoutSession.objects.filter(pk=session.pk).update(started_at=now-timedelta(minutes=30), ended_at=now, status="completed")
        WaterEntry.objects.create(user=self.owner, date=self.today, amount_ml=250)
        response = self.client.get("/api/progress/analytics/?days=7")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(len(data["daily"]), 7)
        self.assertEqual(data["daily"][-1]["calories"], 180)
        self.assertEqual(data["daily"][-2]["calories"], 0)
        self.assertIsNone(data["daily"][-3]["calories"])
        self.assertEqual(data["previous"]["total_calories"], 120)
        self.assertEqual(data["totals"]["recorded_days"], 2)
        self.assertEqual(data["totals"]["average_calories"], 90)
        self.assertEqual(data["totals"]["total_duration_minutes"], 30)
        self.assertEqual(data["totals"]["water_ml"], 250)
        self.assertEqual(data["totals"]["protein"], 18)
        self.assertTrue(data["milestones"]["first_meal"])
        self.assertTrue(data["milestones"]["first_workout"])
        self.assertFalse(data["milestones"]["five_workouts"])
        self.assertEqual(len(self.client.get("/api/progress/analytics/?days=90").json()["daily"]), 90)
        self.assertEqual(self.client.get("/api/progress/analytics/?days=365").status_code, 400)
        self.client.credentials()
        self.assertEqual(self.client.get("/api/progress/analytics/").status_code, 401)

    def test_badges_and_zero_goal_use_only_owner_history(self):
        now = timezone.now()
        goal = Goal.objects.create(user=self.owner, daily_calorie_target=2100, weekly_workout_target=0)
        for offset in [0, 0, 1, 3, 4]:
            session = WorkoutSession.objects.create(user=self.owner, title="Completed")
            end = now - timedelta(days=offset)
            WorkoutSession.objects.filter(pk=session.pk).update(
                started_at=end - timedelta(minutes=20), ended_at=end, status="completed"
            )
        url = "/api/progress/analytics/?days=30"
        badges = self.client.get(url).json()["milestones"]
        self.assertTrue(badges["active_week"])
        self.assertTrue(badges["five_workouts"])
        self.assertFalse(badges["ten_workouts"])
        self.assertFalse(badges["weekly_goal"])
        goal.weekly_workout_target = 2
        goal.save()
        self.assertTrue(self.client.get(url).json()["milestones"]["weekly_goal"])
        self.authenticate(self.other)
        self.assertFalse(any(self.client.get(url).json()["milestones"].values()))

    def test_analytics_query_count_does_not_scale_with_days(self):
        from .analytics import activity_analytics
        food = Food.objects.create(name="Large journal", calories_per_100g=120)
        now = timezone.now()
        MealEntry.objects.bulk_create([
            MealEntry(user=self.owner, food=food, quantity_grams=100, meal_type="lunch",
                      consumed_at=now - timedelta(days=i % 90))
            for i in range(900)
        ])
        Goal.objects.create(user=self.owner, daily_calorie_target=2100, weekly_workout_target=3)
        with self.assertNumQueries(8):
            activity_analytics(self.owner, 7)
        with self.assertNumQueries(8):
            data = activity_analytics(self.owner, 90)
        self.assertEqual(data["totals"]["recorded_days"], 90)
        self.assertEqual(data["totals"]["total_calories"], 108000)

    def test_period_includes_only_declared_nights_measures_and_completed_sets(self):
        from datetime import time
        from accounts.models import SleepEntry
        from workouts.models import WorkoutSet, Exercise
        day = self.today - timedelta(days=2)
        for user in [self.owner, self.other]:
            WeightEntry.objects.create(user=user, date=day, weight_kg=70)
            SleepEntry.objects.create(user=user, date=day, bedtime=time(23), wake_time=time(7), quality=4)
            WaterEntry.objects.create(user=user, date=day, amount_ml=350)
            session = WorkoutSession.objects.create(user=user, title="Fitness")
            end = timezone.now() - timedelta(days=2)
            WorkoutSession.objects.filter(pk=session.pk).update(
                status="completed", started_at=end-timedelta(minutes=20), ended_at=end)
            exercise = Exercise.objects.create(name=user.username)
            WorkoutSet.objects.create(workout_session=session, exercise=exercise, set_number=1, reps=5, weight_kg=6)
            WorkoutSet.objects.create(workout_session=session, exercise=exercise, set_number=2, duration_seconds=25)
        url = "/api/progress/analytics/?days=7&end="
        result = self.client.get(url + str(day)).json()
        values = result["totals"]
        self.assertEqual([values[k] for k in ("sets", "volume_kg", "set_seconds", "total_duration_minutes")],
                         [2, 30, 25, 20])
        self.assertEqual([values[k] for k in ("average_sleep_minutes", "average_water_ml", "average_weight_kg")],
                         [480, 350, 70])
        self.assertIsNone(result["previous"]["average_sleep_minutes"])
        self.assertIsNone(result["daily"][0]["weight_kg"])
        for invalid in ("0001-01-01", "invalid", "9999-12-31"):
            self.assertEqual(self.client.get(url + invalid).status_code, 400)
