import django.core.validators
import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):
    initial = True

    dependencies = [migrations.swappable_dependency(settings.AUTH_USER_MODEL)]

    operations = [
        migrations.CreateModel(
            name="Exercise",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("name", models.CharField(max_length=150, unique=True)),
                ("description", models.TextField(blank=True)),
                ("muscle_group", models.CharField(db_index=True, max_length=80)),
                ("equipment", models.CharField(blank=True, max_length=120)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
            ],
            options={"ordering": ["name", "id"]},
        ),
        migrations.CreateModel(
            name="WorkoutSession",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("title", models.CharField(max_length=150)),
                ("started_at", models.DateTimeField(auto_now_add=True)),
                ("ended_at", models.DateTimeField(blank=True, null=True)),
                ("status", models.CharField(choices=[("in_progress", "In progress"), ("completed", "Completed")], default="in_progress", max_length=12)),
                ("notes", models.TextField(blank=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("user", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="workout_sessions", to=settings.AUTH_USER_MODEL)),
            ],
            options={"ordering": ["-started_at", "-id"]},
        ),
        migrations.CreateModel(
            name="WorkoutSet",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("set_number", models.PositiveIntegerField(validators=[django.core.validators.MinValueValidator(1)])),
                ("reps", models.PositiveIntegerField(blank=True, null=True)),
                ("weight_kg", models.DecimalField(blank=True, decimal_places=2, max_digits=7, null=True, validators=[django.core.validators.MinValueValidator(0)])),
                ("duration_seconds", models.PositiveIntegerField(blank=True, null=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("exercise", models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name="workout_sets", to="workouts.exercise")),
                ("workout_session", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="sets", to="workouts.workoutsession")),
            ],
            options={"ordering": ["set_number", "id"]},
        ),
        migrations.AddConstraint(model_name="workoutsession", constraint=models.CheckConstraint(condition=models.Q(models.Q(("status", "in_progress"), ("ended_at__isnull", True)), models.Q(("status", "completed"), ("ended_at__isnull", False)), _ connector="OR"), name="workout_status_end_consistent")),
        migrations.AddConstraint(model_name="workoutsession", constraint=models.CheckConstraint(condition=models.Q(("ended_at__isnull", True), ("ended_at__gte", models.F("started_at")), _ connector="OR"), name="workout_end_after_start")),
        migrations.AddIndex(model_name="workoutsession", index=models.Index(fields=["user", "-started_at", "-id"], name="workout_user_started_idx")),
        migrations.AddConstraint(model_name="workoutset", constraint=models.CheckConstraint(condition=models.Q(("set_number__gte", 1)), name="workout_set_number_positive")),
        migrations.AddConstraint(model_name="workoutset", constraint=models.CheckConstraint(condition=models.Q(models.Q(("reps__isnull", True)), models.Q(("reps__gte", 0)), _ connector="OR"), name="workout_reps_nonnegative")),
        migrations.AddConstraint(model_name="workoutset", constraint=models.CheckConstraint(condition=models.Q(models.Q(("weight_kg__isnull", True)), models.Q(("weight_kg__gte", 0)), _ connector="OR"), name="workout_weight_nonnegative")),
        migrations.AddConstraint(model_name="workoutset", constraint=models.CheckConstraint(condition=models.Q(models.Q(("duration_seconds__isnull", True)), models.Q(("duration_seconds__gte", 0)), _ connector="OR"), name="workout_duration_nonnegative")),
        migrations.AddConstraint(model_name="workoutset", constraint=models.CheckConstraint(condition=models.Q(("reps__isnull", False), ("duration_seconds__isnull", False), _ connector="OR"), name="workout_set_has_measurement")),
    ]
