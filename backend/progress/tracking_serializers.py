from collections.abc import Mapping

from django.utils import timezone
from rest_framework import serializers

from .models import TrackingTargets, WaterEntry, WeightEntry


class TrackingSerializer(serializers.ModelSerializer):
    def to_internal_value(self, data):
        if isinstance(data, Mapping):
            writable = {name for name, field in self.fields.items() if not field.read_only}
            unknown = set(data) - writable
            if unknown:
                raise serializers.ValidationError({field: "Champ non autorisé." for field in unknown})
        return super().to_internal_value(data)

    def validate_date(self, value):
        if value > timezone.localdate():
            raise serializers.ValidationError("La date ne peut pas être future.")
        return value


class TrackingTargetsSerializer(TrackingSerializer):
    class Meta:
        model = TrackingTargets
        fields = ("daily_water_target_ml", "target_weight_kg")


class WaterEntrySerializer(TrackingSerializer):
    class Meta:
        model = WaterEntry
        fields = ("id", "date", "amount_ml", "created_at")
        read_only_fields = ("id", "created_at")


class WeightEntrySerializer(TrackingSerializer):
    class Meta:
        model = WeightEntry
        fields = ("id", "date", "weight_kg", "created_at")
        read_only_fields = ("id", "created_at")
