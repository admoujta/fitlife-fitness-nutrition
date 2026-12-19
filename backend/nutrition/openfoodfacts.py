"""Only public product fields enter the shared cache. Never send account information."""
import http.client
import json
import re
import ssl
from datetime import timedelta
from decimal import Decimal, InvalidOperation, ROUND_HALF_UP

import certifi
from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import APIException, NotFound, Throttled

from .models import LookupBudget, ProductCache


class ProductUnavailable(APIException):
    status_code = 503
    default_detail = "Open Food Facts est indisponible. Réessaie ou saisis les valeurs de l’étiquette."


NUTRIENTS = {
    "calories": "energy-kcal", "protein": "proteins", "carbs": "carbohydrates",
    "fat": "fat", "sugars": "sugars", "fiber": "fiber", "salt": "salt",
}
FIELDS = "code,product_name,product_name_fr,brands,image_front_small_url,nutriments,nutriscore_grade,nutrition_data_per,serving_quantity_unit"


def text(value, size=120):
    return " ".join(value.split())[:size] if isinstance(value, str) else ""


def amount(value, maximum):
    try:
        number = Decimal(str(value))
        if number.is_finite() and 0 <= number <= maximum:
            return str(number.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP))
    except InvalidOperation:
        pass
    return None


def normalize(raw):
    nutrients = raw.get("nutriments")
    if not isinstance(nutrients, dict):
        nutrients = {}
    # A volume-based declaration cannot be converted to grams without density.
    by_volume = raw.get("nutrition_data_per") == "100ml" or (
        raw.get("nutrition_data_per") == "serving" and raw.get("serving_quantity_unit") == "ml"
    )
    image = text(raw.get("image_front_small_url"), 512)
    grade = text(raw.get("nutriscore_grade")).upper()
    return {
        "name": text(raw.get("product_name_fr")) or text(raw.get("product_name")),
        "brand": text(raw.get("brands")),
        "image": image if re.fullmatch(r"https://images\.openfoodfacts\.org/images/products/[A-Za-z0-9./_-]+", image) else None,
        "nutriscore": grade if grade in ("A", "B", "C", "D", "E") else None,
        "source": "off",
        **{key: None if by_volume else amount(nutrients.get(field + "_100g"), 1000 if key == "calories" else 100)
           for key, field in NUTRIENTS.items()},
    }


def fetch(barcode):
    client = http.client.HTTPSConnection("world.openfoodfacts.org", timeout=5,
                                        context=ssl.create_default_context(cafile=certifi.where()))
    try:
        client.request("GET", f"/api/v2/product/{barcode}.json?fields={FIELDS}", headers={
            "User-Agent": "FitLife/3.0 (https://github.com/admoujta/fitlife-fitness-nutrition)",
            "Accept": "application/json",
        })
        response = client.getresponse()
        if response.status == 404:
            return None
        if response.status == 429:
            raise Throttled(wait=60)
        if response.status != 200:
            raise ProductUnavailable()
        payload = json.loads(response.read(262144))
        if not isinstance(payload, dict):
            raise ProductUnavailable()
        if payload.get("status") == 0:
            return None
        product = payload.get("product")
        if not isinstance(product, dict) or str(product.get("code", "")).lstrip("0") != barcode.lstrip("0"):
            raise ProductUnavailable()
        return normalize(product)
    except (OSError, http.client.HTTPException, ValueError) as exc:
        raise ProductUnavailable() from exc
    finally:
        client.close()


@transaction.atomic
def reserve(barcode):
    # Keep network I/O outside this short lock. A short-lived sentinel coalesces concurrent scans.
    budget, _ = LookupBudget.objects.select_for_update().get_or_create(pk=1)
    now = timezone.now()
    cached = ProductCache.objects.filter(pk=barcode, expires_at__gt=now).first()
    if cached:
        if cached.product == {}:
            raise Throttled(wait=10)
        return cached
    recent = [ts for ts in budget.requests if ts > now.timestamp() - 60]
    if len(recent) >= 12:
        raise Throttled(wait=60)
    budget.requests = recent + [now.timestamp()]
    budget.save(update_fields=["requests"])
    ProductCache.objects.update_or_create(pk=barcode, defaults={
        "expires_at": now + timedelta(seconds=10), "product": {},
    })
    return None


def lookup(barcode):
    cached = reserve(barcode)
    if cached:
        product = cached.product
    else:
        product = fetch(barcode)
        ttl = timedelta(hours=24) if product else timedelta(minutes=15)
        ProductCache.objects.filter(pk=barcode).update(product=product, expires_at=timezone.now() + ttl)
    if product is None:
        raise NotFound("Produit introuvable. Vérifie le code ou recopie l’étiquette.")
    return product
