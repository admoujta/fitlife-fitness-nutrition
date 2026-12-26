import secrets
from datetime import timedelta
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.db import OperationalError
from django.test import override_settings
from django.utils.timezone import now
from drf_spectacular.generators import SchemaGenerator
from drf_spectacular.validation import validate_schema
from rest_framework.test import APITestCase

from .models import RevokedRefresh, SecurityEvent


class ReleaseTests(APITestCase):
    def test_probes_separate_liveness_and_availability(self):
        self.assertEqual(self.client.get("/api/ready/").json(), {"status": "ready"})
        with patch("core.operations.connection.cursor", side_effect=OperationalError("sensitive")):
            with self.assertLogs("fitlife", level="ERROR") as log:
                response = self.client.get("/api/ready/?probe=sensitive")
            self.assertEqual(response.status_code, 503)
            self.assertEqual(response.json(), {"code": "database_unavailable"})
            self.assertNotIn("sensitive", str(log.output))
            self.assertEqual(self.client.get("/api/health/").status_code, 200)
            self.assertEqual(self.client.post("/api/auth/token/", {}, format="json").status_code, 503)

    def test_member_database_failure_is_retryable(self):
        self.client.force_authenticate(user=get_user_model().objects.create_user("outage"))
        with patch("intelligence.views.Conversation.objects.filter", side_effect=OperationalError("sensitive")):
            with self.assertLogs("fitlife", level="ERROR") as log:
                response = self.client.get("/api/ai/conversations/")
        self.assertEqual(response.status_code, 503)
        self.assertEqual(response["Retry-After"], "10")
        self.assertEqual(response.json(), {"code": "database_unavailable"})
        self.assertNotIn("sensitive", str(log.output))

    def test_json_error_for_unresolved_path(self):
        response = self.client.get("/api/missing/")
        self.assertEqual(response.status_code, 404)
        self.assertEqual(response.json()["code"], "not_found")
        self.assertIn("no-store", response.headers["Cache-Control"])

    def test_login_preserves_password_spaces(self):
        password = " " + secrets.token_urlsafe() + " "
        get_user_model().objects.create_user("spaces", password=password)
        for candidate, status in [(password, 200), (password.strip(), 401)]:
            result = self.client.post("/api/auth/token/", {"username": "spaces", "password": candidate}, format="json")
            self.assertEqual(result.status_code, status)
        self.assertEqual(self.client.post("/api/auth/token/", {"username": 12}, format="json").status_code, 400)

    def test_schema_no_business_reads_and_all_domains(self):
        with self.assertNumQueries(0):
            schema = SchemaGenerator().get_schema(public=True)
        validate_schema(schema)
        paths = schema["paths"]
        self.assertNotIn("/api/internal/purge/", paths)
        for path in ["ready", "auth/token", "ai/programs", "sleep", "profile/reminders",
                     "workouts/sessions", "nutrition/entries", "progress/analytics"]:
            self.assertIn(f"/api/{path}/", paths)
        self.assertIn({"jwtAuth": []}, paths["/api/ai/programs/"]["post"]["security"])
        self.assertIn("201", paths["/api/ai/programs/"]["post"]["responses"])

    def test_cron_secret_is_separate_and_expired_records_only(self):
        url = "/api/internal/purge/"
        secret = secrets.token_urlsafe(48)
        past, future = now() - timedelta(days=9), now() + timedelta(hours=1)
        for instant in (past, future):
            RevokedRefresh.objects.create(jti=secrets.token_hex(16), expires_at=instant)
            SecurityEvent.objects.create(window=instant, scope="login", subject="test")
        with override_settings(CRON_SECRET=""):
            self.assertEqual(self.client.get(url, HTTP_AUTHORIZATION="Bearer ").status_code, 404)
        with override_settings(CRON_SECRET=secret):
            self.assertEqual(self.client.get(url, HTTP_AUTHORIZATION="Bearer unknown").status_code, 404)
            self.assertEqual(RevokedRefresh.objects.count(), 2)
            self.assertEqual(self.client.get(url, HTTP_AUTHORIZATION="Bearer " + secret).status_code, 200)
        self.assertEqual(SecurityEvent.objects.get().window, future)
        self.assertEqual(RevokedRefresh.objects.get().expires_at, future)
