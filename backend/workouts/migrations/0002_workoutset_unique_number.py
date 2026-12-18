from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("workouts", "0001_initial")]

    operations = [
        migrations.AddConstraint(
            model_name="workoutset",
            constraint=models.UniqueConstraint(
                fields=("workout_session", "exercise", "set_number"),
                name="workout_unique_exercise_set_number",
            ),
        ),
    ]
