from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models
from django.db.models import F, Q


class Exercise(models.Model):
    name = models.CharField(max_length=150, unique=True)
    display_name_fr = models.CharField(max_length=150, blank=True, default="")
    description = models.TextField(blank=True)
    description_fr = models.TextField(blank=True, default="")
    muscle_group = models.CharField(max_length=80, db_index=True)
    equipment = models.CharField(max_length=120, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["name", "id"]

    def __str__(self):
        return self.name


class WorkoutSession(models.Model):
    class Status(models.TextChoices):
        IN_PROGRESS = "in_progress", "In progress"
        COMPLETED = "completed", "Completed"

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="workout_sessions"
    )
    title = models.CharField(max_length=150)
    started_at = models.DateTimeField(auto_now_add=True)
    ended_at = models.DateTimeField(null=True, blank=True)
    status = models.CharField(max_length=12, choices=Status.choices, default=Status.IN_PROGRESS)
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-started_at", "-id"]
        indexes = [models.Index(fields=["user", "-started_at", "-id"], name="workout_user_started_idx")]
        constraints = [
            models.CheckConstraint(
                condition=(Q(status="in_progress", ended_at__isnull=True)
                           | Q(status="completed", ended_at__isnull=False)),
                name="workout_status_end_consistent",
            ),
            models.CheckConstraint(
                condition=Q(ended_at__isnull=True) | Q(ended_at__gte=F("started_at")),
                name="workout_end_after_start",
            ),
        ]

    def __str__(self):
        return f"{self.title} ({self.user_id})"


class WorkoutSet(models.Model):
    workout_session = models.ForeignKey(
        WorkoutSession, on_delete=models.CASCADE, related_name="sets"
    )
    exercise = models.ForeignKey(Exercise, on_delete=models.PROTECT, related_name="workout_sets")
    set_number = models.PositiveIntegerField(validators=[MinValueValidator(1)])
    reps = models.PositiveIntegerField(null=True, blank=True)
    weight_kg = models.DecimalField(max_digits=7, decimal_places=2, null=True, blank=True,
                                    validators=[MinValueValidator(0)])
    duration_seconds = models.PositiveIntegerField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["set_number", "id"]
        constraints = [
            models.UniqueConstraint(
                fields=["workout_session", "exercise", "set_number"],
                name="workout_unique_exercise_set_number",
            ),
            models.CheckConstraint(condition=Q(set_number__gte=1), name="workout_set_number_positive"),
            models.CheckConstraint(condition=Q(reps__isnull=True) | Q(reps__gte=0), name="workout_reps_nonnegative"),
            models.CheckConstraint(condition=Q(weight_kg__isnull=True) | Q(weight_kg__gte=0), name="workout_weight_nonnegative"),
            models.CheckConstraint(condition=Q(duration_seconds__isnull=True) | Q(duration_seconds__gte=0), name="workout_duration_nonnegative"),
            models.CheckConstraint(
                condition=Q(reps__isnull=False) | Q(duration_seconds__isnull=False),
                name="workout_set_has_measurement",
            ),
        ]

    def __str__(self):
        return f"{self.exercise.name} · set {self.set_number}"


class ExerciseGuide(models.Model):
    """Map a reference exercise to the locally bundled articulated model."""

    class Level(models.TextChoices):
        BEGINNER = "beginner", "Beginner"
        INTERMEDIATE = "intermediate", "Intermediate"
        ADVANCED = "advanced", "Advanced"

    exercise = models.OneToOneField(Exercise, on_delete=models.CASCADE, related_name="guide")
    difficulty = models.CharField(max_length=12, choices=Level.choices)
    mistake_fr = models.CharField(max_length=180)
    # Optional animation identifiers refer only to built-in poses, never remote scripts.
    motion = models.CharField(max_length=20, blank=True, choices=[
        ("curl", "Curl"), ("lateral_raise", "Lateral raise"), ("front_raise", "Front raise"),
    ])
    secondary_groups = models.JSONField(default=list)


class ExerciseFavorite(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    exercise = models.ForeignKey(Exercise, on_delete=models.CASCADE)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["user", "exercise"], name="unique_user_exercise_favorite"),
        ]
