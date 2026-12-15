
from django.urls import reverse
from rest_framework.test import APITestCase


class HealthAPITests(APITestCase):

    def test_health_endpoint(self):
        response = self.client.get(reverse("health"))

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.data["status"],
            "success"
        )
        self.assertEqual(
            response.data["application"],
            "FitLife"
        )

    def test_post_not_allowed(self):
        response = self.client.post(reverse("health"))

        self.assertEqual(response.status_code, 405)
