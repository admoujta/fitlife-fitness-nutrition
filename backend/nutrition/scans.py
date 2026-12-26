from drf_spectacular.utils import extend_schema_view, extend_schema
from uuid import uuid4

from django.db import transaction
from rest_framework import serializers
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.authentication import JWTAuthentication

from .models import Food, FoodFavorite, ProductScan
from .openfoodfacts import NUTRIENTS, lookup

REQUIRED = ("calories", "protein", "carbs", "fat")


class LabelSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=120)
    brand = serializers.CharField(required=False, allow_blank=True, max_length=120, default="")

    def get_fields(self):
        fields = super().get_fields()
        for key in NUTRIENTS:
            fields[key] = serializers.DecimalField(max_digits=6, decimal_places=2, min_value=0,
                                                    max_value=1000 if key == "calories" else 100,
                                                    required=key in REQUIRED)
        return fields


class ScanSerializer(serializers.Serializer):
    barcode = serializers.RegexField(r"^(?:[0-9]{8}|[0-9]{12,14})$", max_length=14)
    manual = LabelSerializer(required=False)

    def validate_barcode(self, value):
        if not value.strip("0"):
            raise serializers.ValidationError("Code invalide.")
        return value


@transaction.atomic
def record(user, barcode, product):
    scan, _ = ProductScan.objects.select_for_update().get_or_create(
        user=user, barcode=barcode, defaults={"product": product}
    )
    # Keep recipes already linked to meals immutable, even after an OFF refresh.
    if not scan.food_id:
        scan.product = product
        if product["name"] and all(product.get(k) is not None for k in REQUIRED):
            scan.food = Food.objects.create(
                owner=user, name=f"{product['name'][:110]} · {uuid4().hex}",
                display_name_fr=product["name"],
                source_reference=f"{product['source']}:{barcode}",
                **{key + "_per_100g": product[key] for key in REQUIRED},
            )
    scan.save()
    return scan


def present(scan, favorites):
    return {**scan.product, "barcode": scan.barcode, "food": scan.food_id,
            "favorite": scan.food_id in favorites, "scanned_at": scan.scanned_at}


@extend_schema_view(
    post=extend_schema(request=ScanSerializer, responses={200: dict}),
    get=extend_schema(responses={200: {"type": "array", "items": {"type": "object"}}}),
)
class ScansView(APIView):
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated]

    def get(self, request):
        favorites = set(request.user.food_favorites.values_list("food_id", flat=True))
        return Response([present(scan, favorites) for scan in request.user.scans.all()[:50]])

    def post(self, request):
        if not isinstance(request.data, dict) or set(request.data) - {"barcode", "manual"}:
            raise serializers.ValidationError({"detail": "Champs non autorisés."})
        serializer = ScanSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        code = serializer.validated_data["barcode"]
        manual = serializer.validated_data.get("manual")
        known = request.user.scans.filter(barcode=code).first()
        if known and known.food_id:
            product = known.product
        elif manual:
            product = {**{key: str(manual[key]) if key in manual else None for key in NUTRIENTS},
                       "name": manual["name"], "brand": manual["brand"], "source": "manual",
                       "nutriscore": None, "image": None}
            if known and known.product["source"] == "off":
                product.update(source="off+manual", image=known.product["image"],
                               nutriscore=known.product["nutriscore"])
        else:
            product = lookup(code)
        scan = record(request.user, code, product)
        favorites = FoodFavorite.objects.filter(user=request.user, food_id=scan.food_id)
        return Response(present(scan, {scan.food_id} if favorites.exists() else set()))
