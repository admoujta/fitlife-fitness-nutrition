from datetime import timedelta
from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.utils.timezone import now
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken
from .models import RevokedRefresh, SecurityEvent


class ProtectionTests(APITestCase):
    def test_logout_revokes_only_provided_refresh(self):
        user = get_user_model().objects.create_user("tester")
        one, other = [str(RefreshToken.for_user(user)) for _ in range(2)]
        for _ in range(2):
            result = self.client.post("/api/auth/logout/", {"refresh": one}, format="json")
            self.assertEqual(result.status_code, 204)
        self.assertEqual(RevokedRefresh.objects.count(), 1)
        for token, code in [(one, 401), (other, 200)]:
            response = self.client.post("/api/auth/token/refresh/", {"refresh": token}, format="json")
            self.assertEqual(response.status_code, code)
            self.assertIn("no-store", response.headers["Cache-Control"])
        user.delete()
        self.assertEqual(self.client.post("/api/auth/token/refresh/", {"refresh": other}).status_code, 401)

    def test_login_throttle_no_plaintext_and_retention(self):
        for i in range(13):
            # Invalid form exercises the limiter without sending passwords.
            result = self.client.post("/api/auth/token/", {"username": "private-name"},
                                      format="json", REMOTE_ADDR=f"192.0.2.{i}")
        self.assertEqual(result.status_code, 429)
        self.assertIn("Retry-After", result.headers)
        event = SecurityEvent.objects.get(scope="login_account")
        self.assertEqual(event.requests, 12)
        self.assertEqual(event.refused, 13)
        self.assertNotIn("private-name", event.subject)
        SecurityEvent.objects.update(window=now()-timedelta(days=8))
        call_command("purge_security")
        self.assertFalse(SecurityEvent.objects.exists())

    def test_request_size_and_forwarded_address(self):
        response = self.client.post("/api/auth/register/", {"data": "x"*66000}, format="json")
        self.assertEqual(response.status_code, 413)
        for i in range(11):
            response = self.client.post("/api/auth/register/", {}, format="json",
                                        HTTP_X_FORWARDED_FOR=f"192.0.2.{i}")
        self.assertEqual(response.status_code, 429)
