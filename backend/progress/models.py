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
