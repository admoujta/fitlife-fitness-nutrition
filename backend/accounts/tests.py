
from django.contrib.auth import get_user_model

from rest_framework import status
from rest_framework.test import APITestCase

from .models import UserProfile


User = get_user_model()


class RegisterAPITests(APITestCase):

    def setUp(self):
        self.url = "/api/auth/register/"

        self.valid_payload = {
            "username": "testuser",
            "email": "test@example.com",
            "first_name": "Test",
            "last_name": "User",
            "password": "StrongPass!2026",
            "password_confirm": "StrongPass!2026",
        }

    def test_register_success(self):
        response = self.client.post(
            self.url,
            self.valid_payload,
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(User.objects.filter(username="testuser").exists())

        user = User.objects.get(username="testuser")

        self.assertTrue(hasattr(user, "profile"))
        self.assertEqual(user.profile.fitness_goal, "general_fitness")
        self.assertEqual(user.profile.activity_level, "beginner")
        self.assertTrue(user.check_password("StrongPass!2026"))

        self.assertNotIn("password", response.data)
        self.assertNotIn("password_confirm", response.data)

    def test_register_duplicate_username(self):
        User.objects.create_user(
            username="testuser",
            password="AnotherStrong!2026",
        )

        response = self.client.post(
            self.url,
            self.valid_payload,
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("username", response.data)

    def test_register_duplicate_email(self):
        User.objects.create_user(
            username="existinguser",
            email="test@example.com",
            password="AnotherStrong!2026",
        )

        response = self.client.post(
            self.url,
            self.valid_payload,
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("email", response.data)

    def test_register_password_mismatch(self):
        payload = self.valid_payload.copy()
        payload["password_confirm"] = "DifferentPass!2026"

        response = self.client.post(
            self.url,
            payload,
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("password_confirm", response.data)

    def test_register_weak_password(self):
        payload = self.valid_payload.copy()
        payload["password"] = "123"
        payload["password_confirm"] = "123"

        response = self.client.post(
            self.url,
            payload,
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("password", response.data)


class ProfileAPITests(APITestCase):

    def setUp(self):
        self.url = "/api/profile/"

        self.user = User.objects.create_user(
            username="user1",
            email="user1@example.com",
            first_name="First",
            last_name="User",
            password="StrongPass!2026",
        )

        self.profile = UserProfile.objects.create(
            user=self.user,
        )

        self.other_user = User.objects.create_user(
            username="user2",
            email="user2@example.com",
            first_name="Second",
            last_name="User",
            password="StrongPass!2026",
        )

        self.other_profile = UserProfile.objects.create(
            user=self.other_user,
            fitness_goal="muscle_gain",
            activity_level="advanced",
        )

    def test_get_profile_requires_authentication(self):
        response = self.client.get(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )

    def test_patch_profile_requires_authentication(self):
        response = self.client.patch(
            self.url,
            {"first_name": "Updated"},
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )

    def test_get_own_profile(self):
        self.client.force_authenticate(user=self.user)

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["first_name"], "First")
        self.assertEqual(response.data["last_name"], "User")
        self.assertEqual(response.data["email"], "user1@example.com")
        self.assertEqual(response.data["fitness_goal"], "general_fitness")
        self.assertEqual(response.data["activity_level"], "beginner")

    def test_patch_own_profile(self):
        self.client.force_authenticate(user=self.user)

        payload = {
            "first_name": "Updated",
            "email": "updated@example.com",
            "fitness_goal": "muscle_gain",
            "activity_level": "intermediate",
        }

        response = self.client.patch(
            self.url,
            payload,
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.user.refresh_from_db()
        self.profile.refresh_from_db()

        self.assertEqual(self.user.first_name, "Updated")
        self.assertEqual(self.user.email, "updated@example.com")
        self.assertEqual(self.profile.fitness_goal, "muscle_gain")
        self.assertEqual(self.profile.activity_level, "intermediate")

    def test_patch_does_not_modify_another_user_profile(self):
        self.client.force_authenticate(user=self.user)

        response = self.client.patch(
            self.url,
            {
                "fitness_goal": "weight_loss",
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.other_profile.refresh_from_db()

        self.assertEqual(
            self.other_profile.fitness_goal,
            "muscle_gain",
        )
        self.assertEqual(
            self.other_profile.activity_level,
            "advanced",
        )
