from django.db import migrations, models


def reconcile_legacy_schema(apps, schema_editor):
    """Upgrade the schema recorded by the preliminary version of 0001."""
    connection = schema_editor.connection
    exercise = apps.get_model("workouts", "Exercise")
    session = apps.get_model("workouts", "WorkoutSession")
    workout_set = apps.get_model("workouts", "WorkoutSet")
    legacy_columns = (
        {"id", "name", "muscle_group", "description"},
        {"id", "name", "started_at", "finished_at", "notes", "user_id"},
        {"id", "set_number", "repetitions", "weight_kg", "exercise_id", "session_id"},
    )
    with connection.cursor() as cursor:
        actual_columns = tuple(
            {column.name for column in connection.introspection.get_table_description(cursor, model._meta.db_table)}
            for model in (exercise, session, workout_set)
        )
        expected_columns = tuple(
            {field.column for field in model._meta.local_fields}
            for model in (exercise, session, workout_set)
        )
        if actual_columns == expected_columns:
            return
        if actual_columns != legacy_columns:
            raise RuntimeError("Unexpected workouts schema; inspect the existing columns before migrating.")

        # Keep the legacy rows stable while checking and upgrading their schema.
        cursor.execute("LOCK TABLE workouts_exercise, workouts_workoutsession, workouts_workoutset IN ACCESS EXCLUSIVE MODE")
        for query, message in (
            ("SELECT 1 FROM workouts_exercise WHERE char_length(muscle_group) > 80 LIMIT 1",
             "A legacy muscle group exceeds 80 characters."),
            ("SELECT 1 FROM workouts_workoutsession WHERE finished_at < started_at LIMIT 1",
             "A legacy session ends before its start."),
            ("SELECT 1 FROM workouts_workoutset WHERE set_number < 1 OR repetitions < 0 OR weight_kg < 0 LIMIT 1",
             "A legacy set violates the new measurement constraints."),
        ):
            cursor.execute(query)
            if cursor.fetchone():
                raise RuntimeError(message)

        constraints = connection.introspection.get_constraints(cursor, workout_set._meta.db_table)
        old_unique = constraints.get("unique_workout_set")
        if old_unique and (
            not old_unique["unique"] or
            old_unique["columns"] != ["session_id", "exercise_id", "set_number"]
        ):
            raise RuntimeError("Unexpected legacy workout set uniqueness constraint.")

    # The old timestamps and measurements keep their original values.
    schema_editor.execute("ALTER TABLE workouts_exercise ALTER COLUMN muscle_group TYPE varchar(80)")
    schema_editor.execute("ALTER TABLE workouts_exercise ADD COLUMN equipment varchar(120) NOT NULL DEFAULT ''")
    schema_editor.execute("ALTER TABLE workouts_exercise ALTER COLUMN equipment DROP DEFAULT")
    schema_editor.execute("ALTER TABLE workouts_exercise ADD COLUMN created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP")
    schema_editor.execute("ALTER TABLE workouts_exercise ALTER COLUMN created_at DROP DEFAULT")
    schema_editor.execute("CREATE INDEX workouts_exercise_muscle_group_d1cf5e7a ON workouts_exercise (muscle_group)")
    schema_editor.execute("CREATE INDEX workouts_exercise_muscle_group_d1cf5e7a_like ON workouts_exercise (muscle_group varchar_pattern_ops)")

    schema_editor.execute("ALTER TABLE workouts_workoutsession RENAME COLUMN name TO title")
    schema_editor.execute("ALTER TABLE workouts_workoutsession RENAME COLUMN finished_at TO ended_at")
    schema_editor.execute("""
        ALTER TABLE workouts_workoutsession
        ADD COLUMN status varchar(12),
        ADD COLUMN created_at timestamptz,
        ADD COLUMN updated_at timestamptz
    """)
    schema_editor.execute("""
        UPDATE workouts_workoutsession
        SET status = CASE WHEN ended_at IS NULL THEN 'in_progress' ELSE 'completed' END,
            created_at = started_at,
            updated_at = COALESCE(ended_at, started_at)
    """)
    schema_editor.execute("SET CONSTRAINTS ALL IMMEDIATE")
    schema_editor.execute("""
        ALTER TABLE workouts_workoutsession
        ALTER COLUMN status SET NOT NULL,
        ALTER COLUMN created_at SET NOT NULL,
        ALTER COLUMN updated_at SET NOT NULL
    """)

    schema_editor.execute("ALTER TABLE workouts_workoutset RENAME COLUMN session_id TO workout_session_id")
    schema_editor.execute("ALTER TABLE workouts_workoutset RENAME COLUMN repetitions TO reps")
    schema_editor.execute("""
        ALTER TABLE workouts_workoutset
        ALTER COLUMN reps DROP NOT NULL,
        ALTER COLUMN weight_kg DROP NOT NULL,
        ADD COLUMN duration_seconds integer CHECK (duration_seconds >= 0),
        ADD COLUMN created_at timestamptz
    """)
    schema_editor.execute("""
        UPDATE workouts_workoutset AS sets
        SET created_at = session.started_at
        FROM workouts_workoutsession AS session
        WHERE session.id = sets.workout_session_id
    """)
    schema_editor.execute("SET CONSTRAINTS ALL IMMEDIATE")
    schema_editor.execute("ALTER TABLE workouts_workoutset ALTER COLUMN created_at SET NOT NULL")

    for model in (session, workout_set):
        for constraint in model._meta.constraints:
            schema_editor.add_constraint(model, constraint)
    schema_editor.add_index(session, session._meta.indexes[0])

    # The following AddConstraint installs the equivalent canonical uniqueness
    # constraint. Both operations run in the same migration transaction.
    if old_unique:
        schema_editor.execute("ALTER TABLE workouts_workoutset DROP CONSTRAINT unique_workout_set")


class Migration(migrations.Migration):
    dependencies = [("workouts", "0001_initial")]

    operations = [
        migrations.RunPython(reconcile_legacy_schema, migrations.RunPython.noop),
        migrations.AddConstraint(
            model_name="workoutset",
            constraint=models.UniqueConstraint(
                fields=("workout_session", "exercise", "set_number"),
                name="workout_unique_exercise_set_number",
            ),
        ),
    ]
