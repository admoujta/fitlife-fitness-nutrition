from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from .models import Reminder


class ReminderTests(APITestCase):
    url = "/api/profile/reminders/"
    data = {"kind": "water", "enabled": True, "local_time": "09:30", "weekdays": [1, 3, 7]}

    def connect(self, name):
        user = get_user_model().objects.create_user(username=name)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {RefreshToken.for_user(user).access_token}")

    def test_private_upsert(self):
        self.assertEqual(self.client.get(self.url).status_code, 401)
        self.connect("one")
        for kind in Reminder.KINDS:
            self.assertEqual(self.client.put(self.url, {**self.data, "kind": kind}, format="json").status_code, 200)
        value = {**self.data, "enabled": False, "local_time": "23:59"}
        self.client.put(self.url, value, format="json")
        rows = self.client.get(self.url).json()
        self.assertEqual(len(rows), 8)
        self.assertIn(value, rows)
        self.connect("two")
        self.assertEqual(self.client.get(self.url + "?user_id=1").json(), [])
        self.assertEqual(self.client.put(self.url, self.data, format="json").json(), [self.data])

    def test_schedule_validation(self):
        self.connect("one")
        for invalid in ({"local_time": "24:00"}, {"weekdays": [1, 1]}, {"weekdays": [False]},
                        {"weekdays": [8]}, {"weekdays": []}, {"kind": "other"}, {"user": 2},
                        {"enabled": "false"}):
            with self.subTest(invalid=invalid):
                response = self.client.put(self.url, {**self.data, **invalid}, format="json")
                self.assertEqual(response.status_code, 400)
        self.assertFalse(Reminder.objects.exists())
