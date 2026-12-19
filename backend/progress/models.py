from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models

CALORIE_MIN, CALORIE_MAX = 500, 10000
WORKOUT_MIN, WORKOUT_MAX = 0, 21


class Goal(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="progress_goal",
    )
    daily_calorie_target = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(CALORIE_MIN), MaxValueValidator(CALORIE_MAX)],
    )
    weekly_workout_target = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(WORKOUT_MIN), MaxValueValidator(WORKOUT_MAX)],
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "progress_personal_goal"
        constraints = [
            models.CheckConstraint(
                condition=models.Q(daily_calorie_target__range=(CALORIE_MIN, CALORIE_MAX)),
                name="progress_goal_calorie_range",
            ),
            models.CheckConstraint(
                condition=models.Q(weekly_workout_target__range=(WORKOUT_MIN, WORKOUT_MAX)),
                name="progress_goal_workout_range",
            ),
        ]


class TrackingTargets(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="tracking_targets")
    daily_water_target_ml = models.PositiveSmallIntegerField(null=True, blank=True,
        validators=[MinValueValidator(150), MaxValueValidator(10000)])
    target_weight_kg = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True,
        validators=[MinValueValidator(1), MaxValueValidator(500)])

    class Meta:
        constraints = [
            models.CheckConstraint(condition=models.Q(daily_water_target_ml__isnull=True) | models.Q(daily_water_target_ml__range=(150, 10000)), name="progress_water_target_range"),
            models.CheckConstraint(condition=models.Q(target_weight_kg__isnull=True) | models.Q(target_weight_kg__range=(1, 500)), name="progress_weight_target_range"),
        ]


class WaterEntry(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="water_entries")
    date = models.DateField()
    amount_ml = models.PositiveSmallIntegerField(validators=[MinValueValidator(1), MaxValueValidator(5000)])
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-date", "-created_at", "-id"]
        indexes = [models.Index(fields=["user", "date"], name="progress_water_user_date_idx")]
        constraints = [models.CheckConstraint(condition=models.Q(amount_ml__range=(1, 5000)), name="progress_water_amount_range")]


class WeightEntry(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="weight_entries")
    date = models.DateField()
    weight_kg = models.DecimalField(max_digits=5, decimal_places=2, validators=[MinValueValidator(1), MaxValueValidator(500)])
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-date", "-id"]
        constraints = [
            models.UniqueConstraint(fields=["user", "date"], name="progress_unique_daily_weight"),
            models.CheckConstraint(condition=models.Q(weight_kg__range=(1, 500)), name="progress_weight_range"),
        ]
