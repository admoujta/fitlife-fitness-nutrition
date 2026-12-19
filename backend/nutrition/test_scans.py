from unittest.mock import patch

from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from .models import ProductCache, ProductScan
from .openfoodfacts import normalize


class ProductTests(APITestCase):
    url = "/api/nutrition/scans/"
    code = "3017620422003"
    label = {"name": "Céréales", "calories": 320, "protein": 10, "carbs": 51, "fat": 8}

    def setUp(self):
        self.one, self.two = [get_user_model().objects.create_user(username=name) for name in ("one", "two")]
        self.login_as(self.one)

    def login_as(self, user):
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {RefreshToken.for_user(user).access_token}")

    def scan(self, **kwargs):
        return self.client.post(self.url, {"barcode": self.code, **kwargs}, format="json")

    def test_private_food_is_isolated_across_existing_endpoints(self):
        food = self.scan(manual=self.label).json()["food"]
        payload = {"food": food, "meal_type": "lunch", "quantity_grams": "150.00"}
        response = self.client.post("/api/nutrition/entries/", payload, format="json")
        self.assertEqual(response.json()["calories"], 480)
        path = f"/api/nutrition/foods/{food}/"
        self.assertEqual(self.client.put(path + "favorite/").status_code, 200)
        self.assertTrue(self.client.get(self.url).json()[0]["favorite"])
        self.login_as(self.two)
        self.assertEqual(self.client.get(self.url).json(), [])
        self.assertEqual(self.client.get("/api/nutrition/foods/").json(), [])
        self.assertEqual(self.client.get(path).status_code, 404)
        self.assertEqual(self.client.put(path + "favorite/").status_code, 404)
        self.assertEqual(self.client.post("/api/nutrition/entries/", payload, format="json").status_code, 400)
        self.assertFalse(ProductCache.objects.exists())

    @patch("nutrition.openfoodfacts.fetch")
    def test_cached_product_and_missing_nutrients(self, fetch):
        fetch.return_value = normalize({"product_name": "Test", "nutriments": {"fat_100g": 0},
                                        "image_front_small_url": "https://example.org/fake"})
        first = self.scan().json()
        self.assertEqual(first["fat"], "0.00")
        for field in ("image", "calories", "food", "fiber"):
            self.assertIsNone(first[field])
        self.assertEqual(self.scan().status_code, 200)
        self.assertEqual(ProductScan.objects.count(), 1)
        self.assertTrue(self.scan(manual=self.label).json()["food"])
        self.login_as(self.two)
        self.assertIsNone(self.scan().json()["food"])
        fetch.assert_called_once_with(self.code)

    @patch("nutrition.openfoodfacts.fetch", return_value=None)
    def test_negative_cache_and_rate_limit(self, fetch):
        for _ in range(2):
            self.assertEqual(self.scan().status_code, 404)
        for i in range(11):
            self.assertEqual(self.scan(barcode=str(10000000 + i)).status_code, 404)
        self.assertEqual(self.scan(barcode="12345678").status_code, 429)
        self.assertEqual(fetch.call_count, 12)

    @patch("nutrition.openfoodfacts.http.client.HTTPSConnection")
    def test_timeout_and_manual_recovery(self, connection):
        connection.return_value.getresponse.side_effect = TimeoutError()
        self.assertEqual(self.scan().status_code, 503)
        self.assertEqual(self.scan(manual=self.label).status_code, 200)
        self.assertEqual(connection.call_args.kwargs["timeout"], 5)

    def test_jwt_and_validation(self):
        for fields in [{"barcode": "abc"}, {"user": self.two.pk}, {"manual": {"name": "Test"}},
                       {"manual": {**self.label, "protein": -1}}, {"manual": {**self.label, "carbs": 101}}]:
            self.assertEqual(self.scan(**fields).status_code, 400)
        self.client.credentials()
        self.assertEqual(self.client.get(self.url).status_code, 401)
        self.assertEqual(self.scan().status_code, 401)

    def test_volume_is_not_weight(self):
        data = normalize({"nutrition_data_per": "100ml", "nutriments": {"fat_100g": 5}})
        self.assertIsNone(data["fat"])
