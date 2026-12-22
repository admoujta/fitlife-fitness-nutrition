from decimal import Decimal

from rest_framework import serializers

from nutrition.models import MealEntry
from .models import Conversation, MealAnalysis, Message


class StrictSerializer(serializers.Serializer):
    def to_internal_value(self, data):
        if not isinstance(data, dict) or data.keys() - self.fields.keys():
            raise serializers.ValidationError({"code": "invalid_fields"})
        return super().to_internal_value(data)


class StrictText(serializers.CharField):
    def to_internal_value(self, data):
        if not isinstance(data, str):
            self.fail("invalid")
        try:
            data.encode("utf-8")
        except UnicodeError:
            self.fail("invalid")
        return super().to_internal_value(data)


class Consent(serializers.BooleanField):
    def to_internal_value(self, data):
        if data is not True:
            self.fail("invalid")
        return data


class ConversationInput(StrictSerializer):
    title = StrictText(max_length=80)


class ConversationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Conversation
        fields = ("id", "title", "updated_at")


class MessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = Message
        fields = ("id", "role", "content", "created_at")


class AnalysisSerializer(serializers.ModelSerializer):
    class Meta:
        model = MealAnalysis
        fields = ("id", "items", "created_at", "confirmed_at")


class AIRequest(StrictSerializer):
    consent = Consent()
    language = serializers.ChoiceField(choices=["fr", "en", "ar"])


class MessageInput(AIRequest):
    content = StrictText(max_length=1000)
    share_context = serializers.BooleanField(default=False)

    def validate_share_context(self, value):
        if type(self.initial_data.get("share_context", False)) is not bool:
            raise serializers.ValidationError("invalid_consent")
        return value


class PhotoInput(AIRequest):
    image = StrictText(max_length=2_000_000, trim_whitespace=False)


def amount(*, minimum=0, maximum=100):
    return serializers.DecimalField(max_digits=6, decimal_places=2, min_value=Decimal(str(minimum)),
                                    max_value=Decimal(str(maximum)), coerce_to_string=False)


class Portion(StrictSerializer):
    grams = amount(minimum=0.01, maximum=5000)


class Estimate(Portion):
    name = StrictText(max_length=80)
    calories = amount(maximum=1000)
    protein = amount()
    carbs = amount()
    fat = amount()
    confidence = serializers.ChoiceField(choices=["low", "medium", "high"])

    def validate_name(self, value):
        if any(char in value for char in "<>\r\n") or not value.isprintable():
            raise serializers.ValidationError("invalid_name")
        return value


class Detection(StrictSerializer):
    items = Estimate(many=True, max_length=8)


class KnownFood(Portion):
    food = serializers.IntegerField(min_value=1, max_value=2**63 - 1)


class Confirmation(StrictSerializer):
    confirm = Consent()
    meal_type = serializers.ChoiceField(choices=MealEntry.MealType.choices)
    items = serializers.ListField(child=serializers.DictField(), min_length=1, max_length=8)

    def validate_items(self, items):
        checked = []
        for item in items:
            serializer = (KnownFood if "food" in item else Estimate)(data=item)
            serializer.is_valid(raise_exception=True)
            checked.append(serializer.validated_data)
        return checked
