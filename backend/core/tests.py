from datetime import datetime, timedelta, timezone

from django.contrib.auth import get_user_model
from django.test import override_settings
from django.urls import path, reverse

from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework.test import APIClient, APISimpleTestCase, APITestCase
from rest_framework_simplejwt.tokens import AccessToken, RefreshToken

from config.urls import urlpatterns as api_patterns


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

        self.assertEqual(response.status_code, status.HTTP_405_METHOD_NOT_ALLOWED)
        self.assertSetEqual(
            set(response.headers["Allow"].split(", ")), {"GET", "OPTIONS"}
        )


# Exercise the default permission and the session/CSRF path on a test-only view.
@api_view(["POST"])
def default_protected_view(request):
    return Response({"id": request.user.pk})


urlpatterns = [
    *api_patterns,
    path("api/default-protected/", default_protected_view, name="default_protected"),
]


class JWTAuthenticationTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.credentials = {
            "username": "fitlife_test",
            "password": "Only-A-Test-Account123!",
        }
        cls.user = get_user_model().objects.create_user(
            email="fitlife@example.test",
            **cls.credentials,
        )

    def login(self, credentials=None, **headers):
        return self.client.post(
            reverse("token_obtain_pair"),
            self.credentials if credentials is None else credentials,
            format="json",
            **headers,
        )

    def refresh(self, token):
        return self.client.post(
            reverse("token_refresh"), {"refresh": str(token)}, format="json"
        )

    def me(self, token=None):
        headers = {} if token is None else {"HTTP_AUTHORIZATION": f"Bearer {token}"}
        return self.client.get(reverse("current_user"), **headers)

    def assert_unauthorized(self, response):
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(response.headers["WWW-Authenticate"], 'Bearer realm="api"')
        self.assertIn("detail", response.json())

    def test_login_returns_tokens_without_personal_claims(self):
        response = self.login(HTTP_AUTHORIZATION="Bearer invalid-token")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.headers["Content-Type"], "application/json")
        self.assertSetEqual(set(response.json()), {"access", "refresh"})
        for kind, token_type, lifetime in (
            ("access", AccessToken, 15 * 60),
            ("refresh", RefreshToken, 24 * 60 * 60),
        ):
            token = token_type(response.json()[kind])
            self.assertEqual(token["exp"] - token["iat"], lifetime)
            self.assertSetEqual(
                set(token.payload), {"token_type", "exp", "iat", "jti", "user_id"}
            )

    def test_invalid_password_is_rejected(self):
        response = self.login({**self.credentials, "password": "invalid-password"})
        self.assert_unauthorized(response)
        self.assertNotIn("access", response.json())

    def test_login_requires_json_fields(self):
        response = self.login({})

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertSetEqual(set(response.json()), {"username", "password"})

    def test_refresh_token(self):
        login_response = self.login()
        self.assertEqual(login_response.status_code, status.HTTP_200_OK)

        response = self.refresh(login_response.json()["refresh"])

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertSetEqual(set(response.json()), {"access"})
        self.assertEqual(self.me(response.json()["access"]).status_code, status.HTTP_200_OK)

    def test_refresh_rejects_invalid_expired_and_access_tokens(self):
        expired = RefreshToken.for_user(self.user)
        expired.set_exp(from_time=datetime.now(timezone.utc) - timedelta(days=2))
        for label, token in (
            ("invalid", "invalid-token"),
            ("expired", expired),
            ("wrong type", AccessToken.for_user(self.user)),
        ):
            with self.subTest(token=label):
                self.assert_unauthorized(self.refresh(token))

    def test_me_requires_authentication(self):
        self.assert_unauthorized(self.me())

    def test_me_with_valid_jwt(self):
        login_response = self.login()
        self.assertEqual(login_response.status_code, status.HTTP_200_OK)

        response = self.me(login_response.json()["access"])

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.headers["Content-Type"], "application/json")
        self.assertEqual(response.json(), {
            "id": self.user.pk,
            "username": self.user.username,
            "email": self.user.email,
        })

    def test_me_rejects_invalid_expired_and_refresh_tokens(self):
        expired = AccessToken.for_user(self.user)
        expired.set_exp(from_time=datetime.now(timezone.utc) - timedelta(hours=1))
        for label, token in (
            ("invalid", "invalid-token"),
            ("expired", expired),
            ("wrong type", RefreshToken.for_user(self.user)),
        ):
            with self.subTest(token=label):
                self.assert_unauthorized(self.me(token))

    def test_me_rejects_inactive_user(self):
        token = AccessToken.for_user(self.user)
        self.user.is_active = False
        self.user.save(update_fields=["is_active"])

        self.assert_unauthorized(self.me(token))

    def test_unsupported_methods_return_405(self):
        for route in ("token_obtain_pair", "token_refresh"):
            with self.subTest(route=route):
                response = self.client.get(reverse(route))
                self.assertEqual(response.status_code, status.HTTP_405_METHOD_NOT_ALLOWED)

        response = self.client.post(
            reverse("current_user"),
            HTTP_AUTHORIZATION=f"Bearer {AccessToken.for_user(self.user)}",
        )
        self.assertEqual(response.status_code, status.HTTP_405_METHOD_NOT_ALLOWED)

    @override_settings(ROOT_URLCONF=__name__)
    def test_default_permissions_and_session_csrf(self):
        client = APIClient(enforce_csrf_checks=True)
        url = reverse("default_protected")

        self.assert_unauthorized(client.post(url))
        client.force_login(self.user)
        self.assertEqual(client.post(url).status_code, status.HTTP_403_FORBIDDEN)
        response = client.post(
            url, HTTP_AUTHORIZATION=f"Bearer {AccessToken.for_user(self.user)}"
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.json(), {"id": self.user.pk})
