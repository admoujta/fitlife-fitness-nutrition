from decimal import Decimal
from rest_framework import serializers
from .models import Food, MealEntry
from .nutrition_calculations import nutrition_for_quantity


class FoodSerializer(serializers.ModelSerializer):
    class Meta:
        model = Food
        fields = ("id", "name", "calories_per_100g", "protein_per_100g", "carbs_per_100g", "fat_per_100g")
        read_only_fields = fields


class MealEntrySerializer(serializers.ModelSerializer):
    consumed_at = serializers.DateTimeField(required=False)
    food_name = serializers.CharField(source="food.name", read_only=True)
    calories = serializers.SerializerMethodField()
    protein = serializers.SerializerMethodField()
    carbs = serializers.SerializerMethodField()
    fat = serializers.SerializerMethodField()

    class Meta:
        model = MealEntry
        fields = ("id", "food", "food_name", "meal_type", "quantity_grams", "consumed_at", "calories", "protein", "carbs", "fat")
        read_only_fields = ("id", "food_name", "calories", "protein", "carbs", "fat")

    def validate_quantity_grams(self, value):
        if value <= Decimal("0") or value > Decimal("100000"):
            raise serializers.ValidationError("Quantity must be greater than 0 and at most 100000 grams.")
        return value

    def _value(self, obj, field):
        value = nutrition_for_quantity(
            getattr(obj.food, field + "_per_100g"), obj.quantity_grams
        )
        return format(value, ".2f")

    def get_calories(self, obj):
        return self._value(obj, "calories")

    def get_protein(self, obj):
        return self._value(obj, "protein")

    def get_carbs(self, obj):
        return self._value(obj, "carbs")

    def get_fat(self, obj):
        return self._value(obj, "fat")
