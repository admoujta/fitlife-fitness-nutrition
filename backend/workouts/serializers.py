from collections.abc import Mapping

from django.utils import timezone
from rest_framework import serializers

from .models import Exercise, ExerciseGuide, WorkoutSession, WorkoutSet


class ExerciseGuideSerializer(serializers.ModelSerializer):
    class Meta:
        model = ExerciseGuide
        fields = ("difficulty", "mistake_fr", "secondary_groups", "motion")
        read_only_fields = fields


class ExerciseSerializer(serializers.ModelSerializer):
    guide = ExerciseGuideSerializer(read_only=True, allow_null=True)
    is_favorite = serializers.BooleanField(read_only=True)


    class Meta:
        model = Exercise
        fields = ("id", "name", "display_name_fr", "description", "description_fr", "muscle_group", "equipment",
                  "created_at", "guide", "is_favorite")
        read_only_fields = fields


class WorkoutInputSerializer(serializers.ModelSerializer):
    def to_internal_value(self, data):
        if isinstance(data, Mapping):
            writable = {name for name, field in self.fields.items() if not field.read_only}
            unknown = set(data) - writable
            if unknown:
                raise serializers.ValidationError({field: "Field not allowed." for field in sorted(unknown)})
        return super().to_internal_value(data)


class WorkoutSetSerializer(WorkoutInputSerializer):
    exercise_name = serializers.CharField(source="exercise.name", read_only=True)
    exercise_name_fr = serializers.CharField(source="exercise.display_name_fr", read_only=True)

    class Meta:
        model = WorkoutSet
        fields = ("id", "exercise", "exercise_name", "exercise_name_fr", "set_number", "reps", "weight_kg",
                  "duration_seconds", "created_at")
        read_only_fields = ("id", "exercise_name", "exercise_name_fr", "created_at")
        extra_kwargs = {"reps": {"required": False, "allow_null": True},
                        "weight_kg": {"required": False, "allow_null": True},
                        "duration_seconds": {"required": False, "allow_null": True}}

    def validate(self, attrs):
        values = {field: attrs.get(field, getattr(self.instance, field, None))
                  for field in ("reps", "duration_seconds")}
        if values["reps"] is None and values["duration_seconds"] is None:
            raise serializers.ValidationError("Provide reps or duration_seconds.")
        session = self.context.get("workout_session") or getattr(self.instance, "workout_session", None)
        exercise = attrs.get("exercise", getattr(self.instance, "exercise", None))
        number = attrs.get("set_number", getattr(self.instance, "set_number", None))
        if session and exercise and number and WorkoutSet.objects.filter(
            workout_session=session, exercise=exercise, set_number=number
        ).exclude(pk=getattr(self.instance, "pk", None)).exists():
            raise serializers.ValidationError({"set_number": "This number is already used for this exercise in the session."})
        return attrs


class WorkoutSessionSerializer(WorkoutInputSerializer):
    sets = WorkoutSetSerializer(many=True, read_only=True)
    duration_minutes = serializers.SerializerMethodField()

    class Meta:
        model = WorkoutSession
        fields = ("id", "title", "started_at", "ended_at", "status", "notes", "created_at",
                  "updated_at", "duration_minutes", "sets")
        read_only_fields = ("id", "started_at", "ended_at", "created_at", "updated_at", "duration_minutes", "sets")
        extra_kwargs = {"notes": {"max_length": 8000}}

    def get_duration_minutes(self, obj) -> int | None:
        if not obj.ended_at:
            return None
        seconds = (obj.ended_at - obj.started_at).total_seconds()
        return int((seconds + 30) // 60)

    def validate(self, attrs):
        status = attrs.get("status", getattr(self.instance, "status", WorkoutSession.Status.IN_PROGRESS))
        ended_at = attrs.get("ended_at", getattr(self.instance, "ended_at", None))
        started_at = getattr(self.instance, "started_at", None)
        if self.instance is None and status != WorkoutSession.Status.IN_PROGRESS:
            raise serializers.ValidationError({"status": "Create the session in progress, then close it with PATCH."})
        if status == WorkoutSession.Status.COMPLETED:
            ended_at = timezone.now()
            attrs["ended_at"] = ended_at
            if started_at and ended_at < started_at:
                raise serializers.ValidationError({"status": "The session start time is in the future."})
        elif ended_at is not None:
            raise serializers.ValidationError({"ended_at": "An in-progress session cannot have ended_at."})
        if self.instance and self.instance.status == WorkoutSession.Status.COMPLETED:
            raise serializers.ValidationError("Completed sessions are immutable.")
        return attrs
