from django.contrib.auth import get_user_model
from django.urls import reverse

from rest_framework import status
from rest_framework.test import APISimpleTestCase, APITestCase


# ============================================================
# 1. HEALTH API TESTS
# ============================================================

class HealthAPITests(APISimpleTestCase):

    def test_health_endpoint(self):
        response = self.client.get(reverse("health"), HTTP_ACCEPT="application/json")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.headers["Content-Type"], "application/json")
        self.assertEqual(response.json(), {
            "status": "success",
            "application": "FitLife",
            "service": "Backend API",
            "message": "FitLife API is running",
        })

    def test_health_ignores_invalid_credentials(self):
        response = self.client.get(
            reverse("health"),
            HTTP_AUTHORIZATION="Bearer invalid-token",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_post_not_allowed(self):
        response = self.client.post(reverse("health"))

        self.assertEqual(
            response.status_code,
            status.HTTP_405_METHOD_NOT_ALLOWED,
        )
        self.assertSetEqual(set(response.headers["Allow"].split(", ")), {"GET", "OPTIONS"})


# ============================================================
# 2. JWT AUTHENTICATION TESTS
# ============================================================

class JWTAuthenticationTests(APITestCase):

    def setUp(self):
        self.username = "fitlife_test"
        self.password = "TestFitLife_2026!Secure"

        self.user = get_user_model().objects.create_user(
            username=self.username,
            password=self.password,
        )

    def test_login_returns_tokens(self):
        response = self.client.post(
            reverse("token_obtain_pair"),
            {
                "username": self.username,
                "password": self.password,
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)

    def test_invalid_password_is_rejected(self):
        response = self.client.post(
            reverse("token_obtain_pair"),
            {
                "username": self.username,
                "password": "incorrect-password",
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )

    def test_refresh_token(self):
        login_response = self.client.post(
            reverse("token_obtain_pair"),
            {
                "username": self.username,
                "password": self.password,
            },
            format="json",
        )

        self.assertEqual(login_response.status_code, 200)

        refresh_token = login_response.data["refresh"]

        response = self.client.post(
            reverse("token_refresh"),
            {
                "refresh": refresh_token,
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )
        self.assertIn("access", response.data)

    def test_me_requires_authentication(self):
        response = self.client.get(
            reverse("current_user")
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )

    def test_me_with_valid_jwt(self):
        login = self.client.post(
            reverse("token_obtain_pair"),
            {
                "username": self.username,
                "password": self.password,
            },
            format="json",
        )

        self.assertEqual(login.status_code, 200)

        access_token = login.data["access"]

        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {access_token}"
        )

        response = self.client.get(
            reverse("current_user")
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.data["username"],
            self.username,
        )
