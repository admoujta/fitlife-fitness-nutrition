from datetime import timedelta
from decimal import Decimal

from django.utils import timezone
from rest_framework import serializers

from nutrition.models import MealEntry
from .models import Conversation, MealAnalysis, Message, PlannedSession, Program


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
    request_id = serializers.UUIDField(required=False)
    title = StrictText(max_length=80)


class ConversationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Conversation
        fields = ("id", "title", "updated_at")


class MessageSerializer(serializers.ModelSerializer):
    program_id = serializers.IntegerField(source="program.pk", read_only=True, default=None)

    class Meta:
        model = Message
        fields = ("id", "role", "content", "created_at", "recipient", "sessions", "suggestions", "program_id")


class PlannedSessionSerializer(serializers.ModelSerializer):
    status = serializers.CharField(source="workout.status", default=None, read_only=True)

    class Meta:
        model = PlannedSession
        fields = ("id", "date", "instructions", "workout", "status")


class ProgramSerializer(serializers.ModelSerializer):
    sessions = PlannedSessionSerializer(many=True, read_only=True)

    class Meta:
        model = Program
        fields = ("id", "message", "created_at", "sessions")


class ConfirmStart(StrictSerializer):
    confirm = Consent()


class ScheduleInput(ConfirmStart):
    message = serializers.IntegerField(min_value=1, max_value=2**63 - 1)
    dates = serializers.ListField(child=serializers.DateField(), min_length=1, max_length=4)

    def validate_dates(self, dates):
        today = timezone.now().date()
        if dates != sorted(set(dates)) or dates[0] < today or dates[-1] > today + timedelta(days=365):
            raise serializers.ValidationError("invalid_schedule")
        return dates


class AnalysisSerializer(serializers.ModelSerializer):
    class Meta:
        model = MealAnalysis
        fields = ("id", "items", "created_at", "confirmed_at")


class AIRequest(StrictSerializer):
    request_id = serializers.UUIDField(required=False)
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


class PlanPreferences(StrictSerializer):
    days = serializers.IntegerField(min_value=1, max_value=4)
    equipment = serializers.ChoiceField(choices=("bodyweight", "dumbbells", "gym"))


class GoogleMessage(MessageInput):
    google_paid = Consent()
    plan = PlanPreferences(required=False)


class PrivateMessage(MessageInput):
    request_id = serializers.UUIDField()
    private_mac = Consent()
    plan = PlanPreferences(required=False)


class PrivatePhoto(PhotoInput):
    request_id = serializers.UUIDField()
    private_mac = Consent()


class LocalMessage(MessageInput):
    local_inference = Consent()
    plan = PlanPreferences(required=False)


class LocalPhoto(PhotoInput):
    local_inference = Consent()


class GooglePhoto(PhotoInput):
    google_paid = Consent()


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

    def validate(self, attrs):
        if sum(attrs[key] for key in ("protein", "carbs", "fat")) > 100:
            raise serializers.ValidationError({"code": "invalid_macros_per_100g"})
        return attrs

    def validate_name(self, value):
        if any(char in value for char in "<>\r\n") or not value.isprintable():
            raise serializers.ValidationError("invalid_name")
        return value


class Detection(StrictSerializer):
    items = Estimate(many=True, max_length=8)


class KnownFood(Portion):
    food = serializers.IntegerField(min_value=1, max_value=2**63 - 1)


class Confirmation(StrictSerializer):
    date = serializers.DateField(required=False)
    confirm = Consent()
    meal_type = serializers.ChoiceField(choices=MealEntry.MealType.choices)
    items = serializers.ListField(child=serializers.DictField(), min_length=1, max_length=8)

    def validate_date(self, value):
        if value > timezone.now().date():
            raise serializers.ValidationError("future_date")
        return value

    def validate_items(self, items):
        checked = []
        for item in items:
            serializer = (KnownFood if "food" in item else Estimate)(data=item)
            serializer.is_valid(raise_exception=True)
            checked.append(serializer.validated_data)
        return checked
