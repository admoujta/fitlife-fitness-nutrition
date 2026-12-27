
from django.conf import settings
from django.db import models


class UserProfile(models.Model):

    FITNESS_GOAL_CHOICES = [
        ("weight_loss", "Weight Loss"),
        ("muscle_gain", "Muscle Gain"),
        ("maintenance", "Maintenance"),
        ("general_fitness", "General Fitness"),
    ]

    ACTIVITY_LEVEL_CHOICES = [
        ("beginner", "Beginner"),
        ("intermediate", "Intermediate"),
        ("advanced", "Advanced"),
    ]

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="profile",
    )

    fitness_goal = models.CharField(
        max_length=30,
        choices=FITNESS_GOAL_CHOICES,
        default="general_fitness",
    )

    activity_level = models.CharField(
        max_length=20,
        choices=ACTIVITY_LEVEL_CHOICES,
        default="beginner",
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Profile of {self.user.username}"


class Reminder(models.Model):
    KINDS = ("water", "workout", "breakfast", "lunch", "dinner", "weight", "goals", "bedtime")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="reminders")
    kind = models.CharField(max_length=12, choices=[(key, key) for key in KINDS])
    enabled = models.BooleanField()
    local_time = models.TimeField()
    weekdays = models.JSONField()

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["user", "kind"], name="accounts_unique_reminder"),
        ]
        ordering = ["kind"]


class Preferences(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    language = models.CharField(max_length=2, choices=[(x, x) for x in ("fr", "en", "ar")], default="fr")


class SleepEntry(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    date = models.DateField()
    bedtime = models.TimeField()
    wake_time = models.TimeField()
    quality = models.PositiveSmallIntegerField()
    awakenings = models.PositiveSmallIntegerField(default=0)
    notes = models.CharField(max_length=1000, blank=True)

    class Meta:
        ordering = ["-date"]
        constraints = [
            models.UniqueConstraint(fields=["user", "date"], name="one_sleep_per_wake_day"),
            models.CheckConstraint(condition=models.Q(quality__range=(1, 5)), name="sleep_quality_1_5"),
            models.CheckConstraint(condition=~models.Q(bedtime=models.F("wake_time")), name="sleep_nonzero"),
        ]

    @property
    def duration_minutes(self):
        # Reported local wall times. Never infer time asleep from the awakening count.
        def minutes(t):
            return t.hour * 60 + t.minute
        return (minutes(self.wake_time) - minutes(self.bedtime)) % 1440
