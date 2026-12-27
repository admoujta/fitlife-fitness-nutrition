from datetime import date, timedelta

from django.utils import timezone
from drf_spectacular.utils import extend_schema
from core.schema import days, end, record
from rest_framework import serializers
from rest_framework.decorators import api_view, authentication_classes
from rest_framework.response import Response
from rest_framework_simplejwt.authentication import JWTAuthentication

from .models import Preferences, SleepEntry


class StrictSerializer(serializers.ModelSerializer):
    def to_internal_value(self, data):
        if not isinstance(data, dict) or not data or set(data) - set(self.fields):
            raise serializers.ValidationError({"detail": "Invalid fields."})
        return super().to_internal_value(data)


class PreferenceSerializer(StrictSerializer):
    class Meta:
        model = Preferences
        fields = ["language"]
        extra_kwargs = {"language": {"required": True}}


@extend_schema(request=PreferenceSerializer, responses=PreferenceSerializer)
@api_view(["GET", "PATCH"])
@authentication_classes([JWTAuthentication])
def preferences(request):
    if request.method == "PATCH":
        serializer = PreferenceSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        obj, _ = Preferences.objects.update_or_create(user=request.user, defaults=serializer.validated_data)
    else:
        obj = Preferences.objects.filter(user=request.user).first() or Preferences(user=request.user)
    return Response(PreferenceSerializer(obj).data)


class SleepSerializer(StrictSerializer):
    bedtime = serializers.TimeField(input_formats=["%H:%M"], format="%H:%M")
    wake_time = serializers.TimeField(input_formats=["%H:%M"], format="%H:%M")
    quality = serializers.IntegerField(min_value=1, max_value=5)
    awakenings = serializers.IntegerField(min_value=0, max_value=100)
    notes = serializers.CharField(max_length=1000, allow_blank=True, default="")

    class Meta:
        model = SleepEntry
        fields = ["bedtime", "wake_time", "quality", "awakenings", "notes"]

    def validate(self, data):
        if data["bedtime"] == data["wake_time"]:
            raise serializers.ValidationError({"wake_time": "Times must differ."})
        return data

    def to_representation(self, instance):
        return {**super().to_representation(instance), "date": instance.date.isoformat(),
                "duration_minutes": instance.duration_minutes}


def parse_day(raw):
    day = serializers.DateField().run_validation(raw)
    # The client's local calendar can be one day ahead of UTC.
    if not date(1900, 1, 1) <= day <= timezone.localdate() + timedelta(days=1):
        raise serializers.ValidationError({"date": "Invalid date."})
    return day


@extend_schema(parameters=[days, end], responses={200: record(entries="array", nights="integer", average_minutes="number", average_quality="number", awakenings="integer")})
@api_view(["GET"])
@authentication_classes([JWTAuthentication])
def sleep_list(request):
    end = parse_day(request.query_params.get("end", timezone.localdate().isoformat()))
    days = serializers.ChoiceField(choices=[7, 30, 90]).run_validation(request.query_params.get("days", 7))
    rows = list(SleepEntry.objects.filter(user=request.user, date__range=(end - timedelta(days=days-1), end)))
    count = len(rows)
    return Response({
        "entries": SleepSerializer(rows, many=True).data,
        "nights": count,
        "average_minutes": round(sum(r.duration_minutes for r in rows) / count) if count else None,
        "average_quality": round(sum(r.quality for r in rows) / count, 1) if count else None,
        "awakenings": sum(r.awakenings for r in rows) if count else None,
    })


@extend_schema(methods=["PUT"], request=SleepSerializer, responses={200: SleepSerializer, 201: SleepSerializer, 412: dict})
@extend_schema(methods=["DELETE"], responses={204: None})
@api_view(["PUT", "DELETE"])
@authentication_classes([JWTAuthentication])
def sleep_day(request, day):
    key = {"user": request.user, "date": parse_day(day)}
    if request.method == "DELETE":
        deleted, _ = SleepEntry.objects.filter(**key).delete()
        return Response(status=204 if deleted else 404)
    serializer = SleepSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    if request.headers.get("If-None-Match") == "*":
        entry, created = SleepEntry.objects.get_or_create(**key, defaults=serializer.validated_data)
        if not created:
            return Response({"code": "night_exists"}, status=412)
    else:
        entry, created = SleepEntry.objects.update_or_create(**key, defaults=serializer.validated_data)
    return Response(SleepSerializer(entry).data, status=201 if created else 200)
