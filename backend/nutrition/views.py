from drf_spectacular.utils import extend_schema_view, extend_schema
from core.schema import record, day, OpenApiParameter
from datetime import date, datetime, time, timedelta
from decimal import Decimal
from django.db.models import Max, Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.utils.dateparse import parse_date
from rest_framework import generics, permissions
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView
from .models import Food, FoodFavorite, MealEntry
from .serializers import FoodSerializer, MealEntrySerializer
from .nutrition_calculations import nutrition_for_quantity


def requested_day(value):
    try:
        day = parse_date(value)
    except ValueError:
        day = None
    if day is None:
        raise ValidationError({"date": "Use a valid date in YYYY-MM-DD format."})
    return day


def entries_for_day(entries, day):
    tz = timezone.get_current_timezone()
    start = timezone.make_aware(datetime.combine(day, time.min), tz)
    if day == date.max:
        return entries.filter(consumed_at__range=(start, timezone.make_aware(datetime.max, tz)))
    return entries.filter(consumed_at__gte=start, consumed_at__lt=start + timedelta(days=1))


@extend_schema_view(
    get=extend_schema(parameters=[OpenApiParameter("search")]),
)
class FoodListView(generics.ListAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = FoodSerializer

    def get_queryset(self):
        foods = Food.visible_to(self.request.user)
        search = self.request.query_params.get("search", "").strip()
        return foods.filter(Q(name__icontains=search) | Q(display_name_fr__icontains=search)) if search else foods


class RecentFoodView(generics.ListAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = FoodSerializer

    def get_queryset(self):
        return Food.visible_to(self.request.user).filter(meal_entries__user=self.request.user).annotate(
            last_used=Max("meal_entries__consumed_at", filter=Q(meal_entries__user=self.request.user))
        ).order_by("-last_used", "id")[:8]


class FoodDetailView(generics.RetrieveAPIView):
    permission_classes = [permissions.IsAuthenticated]
    def get_queryset(self):
        return Food.visible_to(self.request.user)

    serializer_class = FoodSerializer


@extend_schema_view(
    get=extend_schema(parameters=[day]),
)
class MealEntryListCreateView(generics.ListCreateAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = MealEntrySerializer

    def get_queryset(self):
        entries = MealEntry.objects.filter(user=self.request.user, food__in=Food.visible_to(self.request.user)).select_related("food")
        date_text = self.request.query_params.get("date")
        if date_text:
            entries = entries_for_day(entries, requested_day(date_text))
        return entries

    def perform_create(self, serializer):
        if "consumed_at" in serializer.validated_data:
            serializer.save(user=self.request.user)
        else:
            serializer.save(user=self.request.user, consumed_at=timezone.now())


class MealEntryDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = MealEntrySerializer

    def get_queryset(self):
        return MealEntry.objects.filter(user=self.request.user, food__in=Food.visible_to(self.request.user)).select_related("food")


@extend_schema_view(
    get=extend_schema(parameters=[day], responses={200: record(date="string", entries_count="integer", totals="object")}),
)
class DailyNutritionSummaryView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        date_text = request.query_params.get("date")
        date_value = requested_day(date_text) if date_text else timezone.localdate()
        entries = entries_for_day(
            MealEntry.objects.filter(user=request.user).select_related("food"),
            date_value,
        )
        totals = {key: Decimal("0.00") for key in ("calories", "protein", "carbs", "fat")}
        count = 0
        for entry in entries.iterator():
            count += 1
            for key in totals:
                totals[key] += nutrition_for_quantity(
                    getattr(entry.food, key + "_per_100g"), entry.quantity_grams
                )
        return Response({
            "date": date_value.isoformat(),
            "entries_count": count,
            "totals": {key: value.quantize(Decimal("0.01")) for key, value in totals.items()},
        })


class FavoriteFoodListView(generics.ListAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = FoodSerializer

    def get_queryset(self):
        return Food.visible_to(self.request.user).filter(favorited_by__user=self.request.user).order_by("display_name_fr", "name", "id")


@extend_schema_view(
    put=extend_schema(request={"application/json": record()}, responses={200: record(favorite="boolean")}),
    delete=extend_schema(responses={204: None}),
)
class FavoriteFoodView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def put(self, request, pk):
        food = get_object_or_404(Food.visible_to(request.user), pk=pk)
        FoodFavorite.objects.get_or_create(user=request.user, food=food)
        return Response({"favorite": True})

    def delete(self, request, pk):
        FoodFavorite.objects.filter(user=request.user, food_id=pk).delete()
        return Response(status=204)
