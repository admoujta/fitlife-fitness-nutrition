from datetime import UTC, datetime
from decimal import Decimal
from importlib import import_module

from django.contrib.auth import get_user_model
from django.db import IntegrityError, connection, transaction
from django.db.migrations.executor import MigrationExecutor
from django.test import TestCase

from .models import WorkoutSession, WorkoutSet


class LegacyWorkoutMigrationTests(TestCase):
    def test_reconciles_legacy_tables_without_losing_rows(self):
        user = get_user_model().objects.create_user(username="legacy_workout")
        started = datetime(2026, 12, 15, 10, tzinfo=UTC)
        finished = datetime(2026, 12, 15, 10, 30, tzinfo=UTC)

        # Temporary tables reproduce the old 0001 schema on this connection.
        # The test transaction leaves the real migrated tables untouched.
        with connection.cursor() as cursor:
            cursor.execute("""
                CREATE TEMP TABLE workouts_exercise (
                    id bigint PRIMARY KEY, name varchar(150) NOT NULL UNIQUE,
                    muscle_group varchar(100) NOT NULL, description text NOT NULL
                ) ON COMMIT DROP
            """)
            cursor.execute("""
                CREATE TEMP TABLE workouts_workoutsession (
                    id bigint PRIMARY KEY, name varchar(150) NOT NULL,
                    started_at timestamptz NOT NULL, finished_at timestamptz,
                    notes text NOT NULL, user_id integer NOT NULL
                ) ON COMMIT DROP
            """)
            cursor.execute("""
                CREATE TEMP TABLE workouts_workoutset (
                    id bigint PRIMARY KEY, set_number integer NOT NULL CHECK (set_number >= 0),
                    repetitions integer NOT NULL CHECK (repetitions >= 0), weight_kg numeric(7,2) NOT NULL,
                    exercise_id bigint NOT NULL REFERENCES workouts_exercise(id),
                    session_id bigint NOT NULL REFERENCES workouts_workoutsession(id),
                    CONSTRAINT unique_workout_set UNIQUE (session_id, exercise_id, set_number)
                ) ON COMMIT DROP
            """)
            cursor.execute("INSERT INTO workouts_exercise VALUES (11, 'Legacy squat', 'Legs', 'Description')")
            cursor.execute(
                "INSERT INTO workouts_workoutsession VALUES (21, 'Legacy session', %s, %s, 'Notes', %s), "
                "(22, 'Unfinished', %s, NULL, '', %s)",
                [started, finished, user.pk, started, user.pk],
            )
            cursor.execute("INSERT INTO workouts_workoutset VALUES (31, 0, 8, 12.50, 11, 21)")

        migration = import_module("workouts.migrations.0002_workoutset_unique_number")
        historical = MigrationExecutor(connection).loader.project_state([
            ("workouts", "0001_initial"),
        ]).apps
        with connection.schema_editor(atomic=False) as editor:
            with self.assertRaisesRegex(RuntimeError, "measurement constraints"):
                with transaction.atomic():
                    migration.reconcile_legacy_schema(historical, editor)

        with connection.cursor() as cursor:
            cursor.execute("UPDATE workouts_workoutset SET set_number = 1 WHERE id = 31")
        with connection.schema_editor(atomic=False) as editor:
            migration.reconcile_legacy_schema(historical, editor)
            editor.add_constraint(historical.get_model("workouts", "WorkoutSet"), migration.Migration.operations[1].constraint)

        exercise = historical.get_model("workouts", "Exercise").objects.get(pk=11)
        session = WorkoutSession.objects.get(pk=21)
        workout_set = WorkoutSet.objects.get(pk=31)
        self.assertEqual((exercise.name, exercise.description, exercise.equipment), ("Legacy squat", "Description", ""))
        self.assertIsNotNone(exercise.created_at)
        self.assertEqual((session.title, session.notes, session.user_id), ("Legacy session", "Notes", user.pk))
        self.assertEqual((session.started_at, session.ended_at, session.status), (started, finished, "completed"))
        self.assertEqual((session.created_at, session.updated_at), (started, finished))
        self.assertEqual(WorkoutSession.objects.get(pk=22).status, "in_progress")
        self.assertEqual((workout_set.exercise_id, workout_set.workout_session_id), (11, 21))
        self.assertEqual((workout_set.reps, workout_set.weight_kg, workout_set.duration_seconds), (8, Decimal("12.50"), None))
        self.assertEqual(workout_set.created_at, started)

        with connection.cursor() as cursor:
            indexes = connection.introspection.get_constraints(cursor, "workouts_workoutset")
            self.assertTrue(indexes["workout_unique_exercise_set_number"]["unique"])
            self.assertNotIn("unique_workout_set", indexes)
            self.assertIn("workout_set_has_measurement", indexes)
        with self.assertRaises(IntegrityError), transaction.atomic():
            with connection.cursor() as cursor:
                cursor.execute("""
                    INSERT INTO workouts_workoutset
                    (id, set_number, reps, exercise_id, workout_session_id, created_at)
                    VALUES (32, 1, 1, 11, 21, %s)
                """, [started])

        # A canonical database needs no schema repair on later calls.
        with connection.schema_editor(atomic=False) as editor:
            migration.reconcile_legacy_schema(historical, editor)
        self.assertEqual(WorkoutSet.objects.get(pk=31).reps, 8)
