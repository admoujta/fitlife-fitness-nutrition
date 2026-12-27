from datetime import timedelta

from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import AccessToken

from .models import SleepEntry


class RecoveryTests(APITestCase):
    entry = {"bedtime": "22:30", "wake_time": "06:00", "quality": 4, "awakenings": 1, "notes": "Personal"}
    url = "/api/sleep/"

    def connect(self, name):
        user = get_user_model().objects.create_user(username=name)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {AccessToken.for_user(user)}")
        return user

    def test_sleep_private_upsert(self):
        day = self.url + "2026-01-01/"
        self.assertEqual(self.client.get(self.url).status_code, 401)
        self.assertEqual(self.client.put(day, self.entry, format="json").status_code, 401)
        self.connect("alice")
        result = self.client.put(day, self.entry, format="json")
        self.assertEqual(result.status_code, 201)
        self.assertEqual(result.json()["duration_minutes"], 450)
        self.assertEqual(self.client.put(day, self.entry, format="json").status_code, 200)
        duplicate = self.client.put(day, {**self.entry, "notes": "overwrite"}, format="json",
                                    HTTP_IF_NONE_MATCH="*")
        self.assertEqual(duplicate.status_code, 412)
        self.assertEqual(SleepEntry.objects.get().notes, self.entry["notes"])
        self.connect("bob")
        self.assertEqual(self.client.delete(day).status_code, 404)
        self.assertEqual(self.client.get(self.url+"?end=2026-01-01&user=1").json()["entries"], [])
        self.assertEqual(self.client.put(day, self.entry, format="json").status_code, 201)
        self.assertEqual(self.client.delete(day).status_code, 204)
        self.assertEqual(SleepEntry.objects.get().user.username, "alice")

    def test_validate_sleep(self):
        self.connect("alice")
        for change in [{"bedtime": "25:00"}, {"quality": 6}, {"quality": 0}, {"awakenings": -1},
                       {"wake_time": "22:30"}, {"user": 1}, {"duration_minutes": 1}, {"notes": "a"*1001}]:
            result = self.client.put(self.url+"2026-01-01/", {**self.entry, **change}, format="json")
            self.assertEqual(result.status_code, 400, change)
        for query in ["days=8", "end=2025-02-29", "end=0001-01-01", "end=9999-12-31"]:
            self.assertEqual(self.client.get(self.url+"?"+query).status_code, 400)
        self.assertEqual(SleepEntry.objects.count(), 0)

    def test_period_excludes_missing_nights(self):
        self.connect("alice")
        self.assertIsNone(self.client.get(self.url).json()["average_minutes"])
        for delta in (0, 6, 7, 30, 90):
            date = timezone.localdate()-timedelta(days=delta)
            self.client.put(f"{self.url}{date}/", self.entry, format="json")
        for days, count in [(7, 2), (30, 3), (90, 4)]:
            data = self.client.get(f"{self.url}?days={days}").json()
            self.assertEqual(data["nights"], count)
            self.assertEqual(data["average_minutes"], 450)
            self.assertEqual(data["average_quality"], 4)
            self.assertEqual(data["awakenings"], count)

    def test_language_is_private(self):
        url = "/api/preferences/"
        self.assertEqual(self.client.get(url).status_code, 401)
        self.connect("alice")
        for value in [{"language": "de"}, {"language": "ar", "user": 3}, {}]:
            self.assertEqual(self.client.patch(url, value, format="json").status_code, 400)
        self.assertEqual(self.client.patch(url, {"language": "ar"}, format="json").status_code, 200)
        self.assertEqual(self.client.get(url).json()["language"], "ar")
        self.connect("bob")
        self.assertEqual(self.client.get(url).json()["language"], "fr")
