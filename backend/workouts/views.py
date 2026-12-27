from drf_spectacular.utils import extend_schema_view, extend_schema
from core.schema import record, OpenApiParameter
from datetime import datetime, time, timedelta, timezone as datetime_timezone

from django.db import transaction
from django.db.models import Count, DurationField, Exists, ExpressionWrapper, F, Max, OuterRef, Sum
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import filters, generics, permissions, status
from rest_framework.exceptions import ValidationError
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.authentication import JWTAuthentication

from .models import Exercise, ExerciseFavorite, ExerciseGuide, WorkoutSession, WorkoutSet
from .serializers import ExerciseSerializer, WorkoutSessionSerializer, WorkoutSetSerializer


class WorkoutPagination(PageNumberPagination):
    page_size = 20


class WorkoutAPIViewMixin:
    authentication_classes = [JWTAuthentication]
    permission_classes = [permissions.IsAuthenticated]


class ExerciseMixin(WorkoutAPIViewMixin):
    serializer_class = ExerciseSerializer

    def get_queryset(self):
        favorites = ExerciseFavorite.objects.filter(user=self.request.user, exercise_id=OuterRef("pk"))
        return Exercise.objects.select_related("guide").annotate(is_favorite=Exists(favorites))


@extend_schema_view(
    get=extend_schema(parameters=[OpenApiParameter(k) for k in ("muscle_group", "equipment", "difficulty")]),
)
class ExerciseListView(ExerciseMixin, generics.ListAPIView):
    filter_backends = [filters.SearchFilter]
    search_fields = ["name", "display_name_fr"]

    def get_queryset(self):
        queryset = super().get_queryset()
        muscle_group = self.request.query_params.get("muscle_group", "").strip()
        equipment = self.request.query_params.get("equipment", "").strip()
        difficulty = self.request.query_params.get("difficulty", "").strip()
        if difficulty:
            if difficulty not in ExerciseGuide.Level.values:
                raise ValidationError({"difficulty": "Use beginner, intermediate or advanced."})
            queryset = queryset.filter(guide__difficulty=difficulty)
        if muscle_group == "Arms":
            queryset = queryset.filter(muscle_group__in=["Biceps", "Triceps", "Arms"])
        elif muscle_group:
            queryset = queryset.filter(muscle_group__iexact=muscle_group)
        if equipment:
            queryset = queryset.filter(equipment__iexact=equipment)
        return queryset


class ExerciseDetailView(ExerciseMixin, generics.RetrieveAPIView):
    pass


@extend_schema_view(
    put=extend_schema(request={"application/json": record()}, responses={200: record(is_favorite="boolean")}),
    delete=extend_schema(responses={204: None}),
)
class ExerciseFavoriteView(WorkoutAPIViewMixin, APIView):
    def put(self, request, pk):
        if request.data != {}:
            raise ValidationError("No fields expected.")
        exercise = get_object_or_404(Exercise, pk=pk)
        ExerciseFavorite.objects.get_or_create(user=request.user, exercise=exercise)
        return Response({"is_favorite": True})

    def delete(self, request, pk):
        exercise = get_object_or_404(Exercise, pk=pk)
        ExerciseFavorite.objects.filter(user=request.user, exercise=exercise).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


@extend_schema_view(
    get=extend_schema(responses={200: {"type": "array", "items": {"type": "object"}}}),
)
class ExerciseHistoryView(WorkoutAPIViewMixin, APIView):
    def get(self, request, pk):
        get_object_or_404(Exercise, pk=pk)
        rows = WorkoutSet.objects.filter(
            exercise_id=pk, workout_session__user=request.user,
            workout_session__status=WorkoutSession.Status.COMPLETED,
        ).order_by().values(
            "workout_session_id", "workout_session__title", "workout_session__ended_at",
        ).annotate(
            sets=Count("id"), total_reps=Sum("reps"), total_duration_seconds=Sum("duration_seconds"),
            max_weight_kg=Max("weight_kg"),
            volume_kg=Sum(F("weight_kg") * F("reps")),
        ).order_by("-workout_session__ended_at", "-workout_session_id")[:30]
        return Response(list(rows))


@extend_schema_view(
    get=extend_schema(parameters=[OpenApiParameter("status", enum=WorkoutSession.Status.values)]),
)
class SessionListCreateView(WorkoutAPIViewMixin, generics.ListCreateAPIView):
    serializer_class = WorkoutSessionSerializer
    pagination_class = WorkoutPagination

    def get_queryset(self):
        queryset = WorkoutSession.objects.filter(user=self.request.user).prefetch_related("sets__exercise")
        session_status = self.request.query_params.get("status")
        if session_status:
            if session_status not in WorkoutSession.Status.values:
                raise ValidationError({"status": "Use in_progress or completed."})
            queryset = queryset.filter(status=session_status)
        return queryset.order_by("-started_at", "-id")

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class SessionDetailView(WorkoutAPIViewMixin, generics.RetrieveUpdateDestroyAPIView):
    serializer_class = WorkoutSessionSerializer
    http_method_names = ["get", "patch", "delete", "head", "options"]

    def get_queryset(self):
        queryset = WorkoutSession.objects.filter(user=self.request.user).prefetch_related("sets__exercise")
        if self.request.method in ("PATCH", "DELETE"):
            queryset = queryset.select_for_update()
        return queryset

    @transaction.atomic
    def patch(self, request, *args, **kwargs):
        return super().patch(request, *args, **kwargs)

    @transaction.atomic
    def delete(self, request, *args, **kwargs):
        return super().delete(request, *args, **kwargs)


class SessionSetCreateView(WorkoutAPIViewMixin, generics.CreateAPIView):
    serializer_class = WorkoutSetSerializer

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        session = get_object_or_404(
            WorkoutSession.objects.select_for_update().filter(user=request.user), pk=kwargs["session_id"]
        )
        if session.status == WorkoutSession.Status.COMPLETED:
            raise ValidationError("Completed sessions are immutable.")
        serializer = self.get_serializer(data=request.data, context={**self.get_serializer_context(), "workout_session": session})
        serializer.is_valid(raise_exception=True)
        serializer.save(workout_session=session)
        headers = self.get_success_headers(serializer.data)
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)


class WorkoutSetDetailView(WorkoutAPIViewMixin, generics.RetrieveUpdateDestroyAPIView):
    serializer_class = WorkoutSetSerializer
    http_method_names = ["patch", "delete", "head", "options"]

    def get_queryset(self):
        return WorkoutSet.objects.filter(workout_session__user=self.request.user).select_related("exercise", "workout_session")

    def get_object(self):
        # Serialize changes to a set with other edits, deletion and completion of
        # its parent session, then read the current set under that lock.
        session_id = get_object_or_404(
            self.get_queryset().values_list("workout_session_id", flat=True),
            pk=self.kwargs["pk"],
        )
        get_object_or_404(
            WorkoutSession.objects.select_for_update().filter(user=self.request.user),
            pk=session_id,
        )
        return super().get_object()

    @transaction.atomic
    def patch(self, request, *args, **kwargs):
        return super().patch(request, *args, **kwargs)

    @transaction.atomic
    def delete(self, request, *args, **kwargs):
        return super().delete(request, *args, **kwargs)

    def perform_update(self, serializer):
        if serializer.instance.workout_session.status == WorkoutSession.Status.COMPLETED:
            raise ValidationError("Completed sessions are immutable.")
        serializer.save()

    def perform_destroy(self, instance):
        if instance.workout_session.status == WorkoutSession.Status.COMPLETED:
            raise ValidationError("Completed sessions are immutable.")
        super().perform_destroy(instance)


@extend_schema_view(
    get=extend_schema(parameters=[OpenApiParameter("period", enum=["week"])], responses={200: record(period="string", completed_sessions="integer", total_duration_minutes="integer", last_session="object")}),
)
class WorkoutSummaryView(WorkoutAPIViewMixin, APIView):
    def get(self, request):
        period = request.query_params.get("period", "week")
        if period != "week":
            raise ValidationError({"period": "Only period=week is supported."})
        today = timezone.now().astimezone(datetime_timezone.utc).date()
        week_start = today - timedelta(days=today.weekday())
        week_end = week_start + timedelta(days=7)
        start = datetime.combine(week_start, time.min, tzinfo=datetime_timezone.utc)
        end = datetime.combine(week_end, time.min, tzinfo=datetime_timezone.utc)
        sessions = WorkoutSession.objects.filter(
            user=request.user, status=WorkoutSession.Status.COMPLETED,
            ended_at__gte=start, ended_at__lt=end, ended_at__isnull=False,
        ).order_by("-ended_at", "-id")
        totals = sessions.aggregate(
            completed_sessions=Count("id"),
            duration=Sum(ExpressionWrapper(
                F("ended_at") - F("started_at"), output_field=DurationField()
            )),
        )
        total_seconds = int((totals["duration"] or timedelta()).total_seconds())
        last_session = sessions.values("id", "title", "ended_at").first()
        return Response({
            "period": "week", "week_start": week_start.isoformat(),
            "week_end_exclusive": week_end.isoformat(), "completed_sessions": totals["completed_sessions"],
            "total_duration_minutes": int((total_seconds + 30) // 60),
            "last_session": ({**last_session, "ended_at": last_session["ended_at"].isoformat()} if last_session else None),
        })
