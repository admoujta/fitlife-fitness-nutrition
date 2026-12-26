from drf_spectacular.utils import extend_schema
from rest_framework import serializers
from rest_framework.decorators import api_view, authentication_classes, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.authentication import JWTAuthentication

from .models import Reminder


class ReminderSerializer(serializers.ModelSerializer):
    local_time = serializers.TimeField(format="%H:%M", input_formats=["%H:%M"])
    weekdays = serializers.ListField(child=serializers.IntegerField(min_value=1, max_value=7),
                                     min_length=1, max_length=7)

    class Meta:
        model = Reminder
        fields = ("kind", "enabled", "local_time", "weekdays")

    def to_internal_value(self, data):
        if not isinstance(data, dict) or set(data) != set(self.fields):
            raise serializers.ValidationError({"detail": "Champs du rappel invalides."})
        if type(data["enabled"]) is not bool:
            raise serializers.ValidationError({"enabled": "Valeur booléenne attendue."})
        days = data["weekdays"]
        if not isinstance(days, list) or any(type(day) is not int for day in days):
            raise serializers.ValidationError({"weekdays": "Jours invalides."})
        if len(days) != len(set(days)):
            raise serializers.ValidationError({"weekdays": "Jour en double."})
        result = super().to_internal_value(data)
        result["weekdays"].sort()
        return result


@extend_schema(request=ReminderSerializer, responses=ReminderSerializer(many=True))
@api_view(["GET", "PUT"])
@authentication_classes([JWTAuthentication])
@permission_classes([IsAuthenticated])
def reminders(request):
    if request.method == "PUT":
        serializer = ReminderSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        fields = dict(serializer.validated_data)
        Reminder.objects.update_or_create(user=request.user, kind=fields.pop("kind"), defaults=fields)
    return Response(ReminderSerializer(request.user.reminders.all(), many=True).data)
