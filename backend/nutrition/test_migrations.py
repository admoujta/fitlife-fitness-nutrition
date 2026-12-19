from datetime import datetime, timezone
from decimal import Decimal
from importlib import import_module

from django.contrib.auth import get_user_model
from django.db import connection
from django.db.migrations.executor import MigrationExecutor
from django.test import TestCase

from .models import Food, MealEntry


class LegacyNutritionMigrationTests(TestCase):
    def test_merge_accepts_both_released_histories_without_rollback(self):
        executor = MigrationExecutor(connection)
        graph = executor.loader.graph
        main = ("nutrition", "0002_reconcile_legacy_schema")
        develop = ("nutrition", "0005_food_favorites")
        target = ("nutrition", "0006_merge_nutrition_histories")
        self.assertEqual(graph.nodes[target].operations, [])
        for previous, missing in [(main, develop), (develop, main)]:
            with self.subTest(previous=previous):
                # Simulate each installation in memory, leaving django_migrations intact.
                executor.loader.applied_migrations = dict.fromkeys(graph.forwards_plan(previous))
                plan = executor.migration_plan([target])
                self.assertFalse(any(backwards for _, backwards in plan))
                steps = [(migration.app_label, migration.name) for migration, _ in plan]
                self.assertIn(missing, steps)
                self.assertNotIn(previous, steps)
                self.assertEqual(steps[-1], target)

    def test_reconciles_legacy_columns_and_preserves_rows(self):
        user = get_user_model().objects.create_user(username="legacy_nutrition_test")
        food = Food.objects.create(
            name="Legacy food", calories_per_100g="7.25", protein_per_100g="1.52",
            carbs_per_100g="2.50", fat_per_100g="0.85",
        )
        stamp = datetime(2026, 12, 15, 12, tzinfo=timezone.utc)
        entry = MealEntry.objects.create(
            user=user, food=food, meal_type=MealEntry.MealType.SNACK,
            quantity_grams="15.50", consumed_at=stamp,
        )
        migration = import_module("nutrition.migrations.0003_reconcile_legacy_schema")
        historical = MigrationExecutor(connection).loader.project_state([
            ("nutrition", "0002_alter_mealentry_quantity_grams"),
        ]).apps

        # PostgreSQL temporary tables shadow the migrated tables in this connection.
        # The enclosing test transaction rolls back both the fixture and its repair.
        with connection.cursor() as cursor:
            cursor.execute("""
                CREATE TEMP TABLE nutrition_food ON COMMIT DROP AS
                SELECT id, name, calories_per_100g::numeric(7, 2),
                       protein_per_100g::numeric(7, 2) AS protein,
                       carbs_per_100g::numeric(7, 2) AS carbohydrates,
                       fat_per_100g::numeric(7, 2) AS fat
                FROM nutrition_food
            """)
            cursor.execute("""
                CREATE TEMP TABLE nutrition_mealentry ON COMMIT DROP AS
                SELECT id, meal_type::varchar(20), quantity_grams::numeric(7, 2) AS quantity_g,
                       consumed_at, food_id, user_id
                FROM nutrition_mealentry
            """)
            cursor.execute("ALTER TABLE nutrition_food ADD PRIMARY KEY (id)")
            cursor.execute("""
                CREATE TEMP TABLE nutrition_legacy_users (id bigint PRIMARY KEY) ON COMMIT DROP
            """)
            cursor.execute("INSERT INTO nutrition_legacy_users (id) VALUES (%s)", [user.pk])
            cursor.execute("""
                ALTER TABLE nutrition_mealentry
                ADD FOREIGN KEY (food_id) REFERENCES nutrition_food (id) DEFERRABLE INITIALLY DEFERRED,
                ADD FOREIGN KEY (user_id) REFERENCES nutrition_legacy_users (id) DEFERRABLE INITIALLY DEFERRED
            """)

        with connection.schema_editor(atomic=False) as editor:
            migration.reconcile_legacy_schema(historical, editor)

        historical_food = historical.get_model("nutrition", "Food")
        restored_food = historical_food.objects.get(pk=food.pk)
        self.assertEqual(
            (restored_food.calories_per_100g, restored_food.protein_per_100g,
             restored_food.carbs_per_100g, restored_food.fat_per_100g),
            tuple(map(Decimal, ("7.25", "1.52", "2.50", "0.85"))),
        )
        self.assertIsNotNone(restored_food.created_at)
        restored_entry = MealEntry.objects.get(pk=entry.pk)
        self.assertEqual(restored_entry.quantity_grams, Decimal("15.50"))
        self.assertEqual(restored_entry.created_at, stamp)
        self.assertEqual((restored_entry.user_id, restored_entry.food_id), (user.pk, food.pk))
        with connection.cursor() as cursor:
            indexes = connection.introspection.get_constraints(cursor, "nutrition_mealentry")
        self.assertEqual(indexes["nutrition_m_user_id_2e57f2_idx"]["columns"], ["user_id", "consumed_at"])

        # A develop database can also be visited by main's older repair.
        previous = import_module("nutrition.migrations.0002_reconcile_legacy_schema")
        with connection.schema_editor(atomic=False) as editor:
            previous.reconcile_legacy_schema(historical, editor)
        # Already reconciled databases retain their rows, timestamps and index.
        with connection.schema_editor(atomic=False) as editor:
            migration.reconcile_legacy_schema(historical, editor)
        self.assertEqual(historical_food.objects.get(pk=food.pk).created_at, restored_food.created_at)
        self.assertEqual(MealEntry.objects.get(pk=entry.pk).created_at, stamp)
