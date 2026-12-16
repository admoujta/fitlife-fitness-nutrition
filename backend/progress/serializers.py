from collections.abc import Mapping

from rest_framework import serializers

from .models import Goal


class GoalSerializer(serializers.ModelSerializer):
    class Meta:
        model = Goal
        fields = ("id", "daily_calorie_target", "weekly_workout_target", "created_at", "updated_at")
        read_only_fields = ("id", "created_at", "updated_at")

    def to_internal_value(self, data):
        if isinstance(data, Mapping):
            writable = {"daily_calorie_target", "weekly_workout_target"}
            errors = {}
            for field, value in data.items():
                if field not in writable:
                    errors[field] = ["Unexpected field."]
                elif type(value) is not int:
                    errors[field] = ["Enter a JSON integer."]
            if errors:
                raise serializers.ValidationError(errors)

        return super().to_internal_value(data)

    def validate(self, values):
        if self.partial and not values:
            raise serializers.ValidationError("Provide at least one goal field.")
        return values
