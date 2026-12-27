from decimal import Decimal
from rest_framework import serializers
from .models import Food, MealEntry
from .nutrition_calculations import nutrition_for_quantity


class FoodSerializer(serializers.ModelSerializer):
    class Meta:
        model = Food
        fields = ("id", "name", "display_name_fr", "source_reference", "calories_per_100g", "protein_per_100g", "carbs_per_100g", "fat_per_100g")
        read_only_fields = fields


class MealEntrySerializer(serializers.ModelSerializer):
    consumed_at = serializers.DateTimeField(required=False)
    source_reference = serializers.CharField(source="food.source_reference", read_only=True)
    food_name = serializers.CharField(source="food.name", read_only=True)
    food_name_fr = serializers.CharField(source="food.display_name_fr", read_only=True)
    calories = serializers.SerializerMethodField()
    protein = serializers.SerializerMethodField()
    carbs = serializers.SerializerMethodField()
    fat = serializers.SerializerMethodField()

    class Meta:
        model = MealEntry
        fields = ("id", "food", "food_name", "food_name_fr", "source_reference", "meal_type", "quantity_grams", "consumed_at", "calories", "protein", "carbs", "fat")
        read_only_fields = ("id", "food_name", "food_name_fr", "calories", "protein", "carbs", "fat")

    def get_fields(self):
        fields = super().get_fields()
        request = self.context.get("request")
        fields["food"].queryset = Food.visible_to(request.user) if request and request.user.is_authenticated else Food.objects.none()
        return fields

    def to_internal_value(self, data):
        if isinstance(data, dict):
            writable = {"food", "quantity_grams", "meal_type", "consumed_at"}
            if not data or set(data) - writable:
                raise serializers.ValidationError({"detail": "Invalid meal fields."})
        return super().to_internal_value(data)

    def validate_quantity_grams(self, value):
        if value <= Decimal("0") or value > Decimal("100000"):
            raise serializers.ValidationError("Quantity must be greater than 0 and at most 100000 grams.")
        return value

    def _value(self, obj, field):
        return nutrition_for_quantity(getattr(obj.food, field + "_per_100g"), obj.quantity_grams)

    def get_calories(self, obj) -> Decimal:
        return self._value(obj, "calories")

    def get_protein(self, obj) -> Decimal:
        return self._value(obj, "protein")

    def get_carbs(self, obj) -> Decimal:
        return self._value(obj, "carbs")

    def get_fat(self, obj) -> Decimal:
        return self._value(obj, "fat")
