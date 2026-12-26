from drf_spectacular.utils import extend_schema_view, extend_schema
from core.schema import days, end, day, record
from datetime import UTC, date, timedelta

from django.db import IntegrityError, transaction
from django.utils import timezone
from rest_framework import generics, permissions
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.authentication import JWTAuthentication

from nutrition.views import requested_day
from .analytics import activity_analytics
from .models import TrackingTargets, WaterEntry, WeightEntry
from .tracking_serializers import TrackingTargetsSerializer, WaterEntrySerializer, WeightEntrySerializer


class PrivateTracking:
    authentication_classes = [JWTAuthentication]
    permission_classes = [permissions.IsAuthenticated]


def requested_period(request, default="7"):
    period = request.query_params.get("days", default)
    if period not in ("7", "30", "90"):
        raise ValidationError({"days": "Choisir 7, 30 ou 90 jours."})
    return int(period)


@extend_schema_view(
    get=extend_schema(parameters=[days, end], responses={200: record(period="integer", daily="array", previous="object", totals="object", milestones="object")}),
)
class AnalyticsView(PrivateTracking, APIView):
    def get(self, request):
        period = requested_period(request)
        raw = request.query_params.get("end")
        through = None
        if raw is not None:
            try:
                through = date.fromisoformat(raw)
            except ValueError as error:
                raise ValidationError({"end": "Use YYYY-MM-DD."}) from error
            today = timezone.now().astimezone(UTC).date()
            if raw != through.isoformat() or through > today or through.toordinal() < 2 * period:
                raise ValidationError({"end": "Use an elapsed or current UTC date in YYYY-MM-DD format."})
        return Response(activity_analytics(request.user, period, through))


@extend_schema_view(
    get=extend_schema(responses=TrackingTargetsSerializer),
    patch=extend_schema(request=TrackingTargetsSerializer, responses=TrackingTargetsSerializer),
)
class TargetsView(PrivateTracking, APIView):
    def get(self, request):
        target = TrackingTargets.objects.filter(user=request.user).first()
        return Response(TrackingTargetsSerializer(target or TrackingTargets()).data)

    def patch(self, request):
        serializer = TrackingTargetsSerializer(data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        if not serializer.validated_data:
            raise ValidationError("Indiquez au moins un objectif.")
        target, _ = TrackingTargets.objects.update_or_create(user=request.user, defaults=serializer.validated_data)
        return Response(TrackingTargetsSerializer(target).data)


@extend_schema_view(
    get=extend_schema(parameters=[day]),
)
class WaterListCreateView(PrivateTracking, generics.ListCreateAPIView):
    serializer_class = WaterEntrySerializer

    def get_queryset(self):
        day = requested_day(self.request.query_params["date"]) if "date" in self.request.query_params else timezone.localdate()
        return WaterEntry.objects.filter(user=self.request.user, date=day)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class WaterDetailView(PrivateTracking, generics.RetrieveUpdateDestroyAPIView):
    serializer_class = WaterEntrySerializer

    def get_queryset(self):
        return WaterEntry.objects.filter(user=self.request.user)


@extend_schema_view(
    get=extend_schema(parameters=[days]),
)
class WeightListCreateView(PrivateTracking, generics.ListCreateAPIView):
    serializer_class = WeightEntrySerializer

    def get_queryset(self):
        period = requested_period(self.request, default="90")
        start = timezone.localdate() - timedelta(days=period - 1)
        return WeightEntry.objects.filter(user=self.request.user, date__gte=start, date__lte=timezone.localdate())

    def perform_create(self, serializer):
        try:
            with transaction.atomic():
                serializer.save(user=self.request.user)
        except IntegrityError as error:
            raise ValidationError({"date": "Une mesure existe déjà pour cette date."}) from error


class WeightDetailView(PrivateTracking, generics.RetrieveUpdateDestroyAPIView):
    serializer_class = WeightEntrySerializer

    def get_queryset(self):
        return WeightEntry.objects.filter(user=self.request.user)

    def perform_update(self, serializer):
        try:
            with transaction.atomic():
                serializer.save()
        except IntegrityError as error:
            raise ValidationError({"date": "Une mesure existe déjà pour cette date."}) from error
