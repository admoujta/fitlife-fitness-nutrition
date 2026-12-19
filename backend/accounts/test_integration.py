from importlib import import_module
from unittest.mock import patch

from django.apps import apps
from django.contrib.auth import get_user_model
from django.db import connection
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from .models import UserProfile

User = get_user_model()


class AccountIntegrationTests(APITestCase):
    def setUp(self):
        self.old = User.objects.create_user(username="before", email="before@example.org")
        self.new = User.objects.create_user(username="second", email="second@example.org")
        self.authenticate(self.old)

    def authenticate(self, user):
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {RefreshToken.for_user(user).access_token}")

    def test_legacy_account_and_cross_account_isolation(self):
        url = "/api/profile/"
        self.assertEqual(self.client.get(url).json()["activity_level"], "beginner")
        self.assertFalse(UserProfile.objects.filter(user=self.old).exists())
        for payload in ({"user_id": self.new.pk}, {"is_staff": True}, {"weight_kg": 70},
                        {"email": "SECOND@example.org"}, {"fitness_goal": "unknown"}, {}):
            self.assertEqual(self.client.patch(url, payload, format="json").status_code, 400)
        self.assertFalse(UserProfile.objects.exists())
        self.assertEqual(self.client.patch(url, {"first_name": "Test", "activity_level": "advanced"},
                                           format="json").status_code, 200)
        self.assertEqual(self.client.get("/api/progress/analytics/").json()["first_name"], "Test")
        self.authenticate(self.new)
        self.assertEqual(self.client.get(url + "?user_id=" + str(self.old.pk)).json()["first_name"], "")
        self.assertEqual(self.client.get(url).json()["activity_level"], "beginner")

    def test_registration_validates_identity_and_exact_password(self):
        url = "/api/auth/register/"
        password = "  Correct-Horse-9387!  "
        data = dict(username="NewMember", email="NEW@example.org", password=password, password_confirm=password)
        for field, value in (("username", "bad name"), ("username", "ＢＥＦＯＲＥ"),
                             ("email", "Before@example.org"), ("password_confirm", password.strip()),
                             ("is_superuser", True)):
            response = self.client.post(url, {**data, field: value}, format="json")
            self.assertEqual(response.status_code, 400)
            self.assertIn(field, response.json())
        similar = {**data, "password": "NewMember", "password_confirm": "NewMember"}
        self.assertIn("password", self.client.post(url, similar, format="json").json())
        self.assertEqual(self.client.post(url, data, format="json").status_code, 201)
        user = User.objects.get(username=data["username"])
        self.assertTrue(user.check_password(password))
        self.assertEqual(user.email, "new@example.org")

    def test_legacy_migration_creates_missing_table_once(self):
        reconcile = import_module("accounts.migrations.0002_reconcile_profile").ensure_profile_table
        # The temporary schema change is rolled back by TestCase.
        with patch.object(UserProfile._meta, "db_table", "accounts_test_reconcile"):
            with connection.schema_editor(atomic=False) as editor:
                reconcile(apps, editor)
            UserProfile.objects.create(user=self.old, activity_level="advanced")
            with connection.schema_editor(atomic=False) as editor:
                reconcile(apps, editor)
            with connection.cursor() as cursor:
                cursor.execute("SELECT activity_level FROM accounts_test_reconcile WHERE user_id=%s", [self.old.pk])
                self.assertEqual(cursor.fetchall(), [("advanced",)])
