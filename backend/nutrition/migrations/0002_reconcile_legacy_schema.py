from decimal import Decimal

from django.core.validators import MinValueValidator
from django.db import migrations, models


def reconcile_legacy_schema(apps, schema_editor):
    """Bring databases initialized with the pre-merge 0001 schema up to date."""
    connection = schema_editor.connection
    with connection.cursor() as cursor:
        for model_name, renamed_columns in (
            ("Food", {
                "protein": "protein_per_100g",
                "carbohydrates": "carbs_per_100g",
                "fat": "fat_per_100g",
            }),
            ("MealEntry", {"quantity_g": "quantity_grams"}),
        ):
            model = apps.get_model("nutrition", model_name)
            table = model._meta.db_table
            columns = {
                column.name
                for column in connection.introspection.get_table_description(cursor, table)
            }
            expected = {field.column for field in model._meta.local_fields}
            legacy = (expected - {"created_at"} - set(renamed_columns.values())) | set(
                renamed_columns
            )
            if columns != legacy:
                if not expected.issubset(columns):
                    raise RuntimeError(f"Unexpected columns in {table}; inspect the local schema.")
                continue

            table = schema_editor.quote_name(table)
            for old, new in renamed_columns.items():
                schema_editor.execute(
                    f"ALTER TABLE {table} RENAME COLUMN "
                    f"{schema_editor.quote_name(old)} TO {schema_editor.quote_name(new)}"
                )
            decimal_columns = (
                ("calories_per_100g", *renamed_columns.values())
                if model_name == "Food"
                else ("quantity_grams",)
            )
            for column in decimal_columns:
                schema_editor.execute(
                    f"ALTER TABLE {table} ALTER COLUMN {schema_editor.quote_name(column)} "
                    "TYPE numeric(8, 2)"
                )
            if model_name == "MealEntry":
                schema_editor.execute(
                    f"ALTER TABLE {table} ALTER COLUMN meal_type TYPE varchar(12)"
                )

            schema_editor.execute(f"ALTER TABLE {table} ADD COLUMN created_at timestamptz")
            created_at = "CURRENT_TIMESTAMP" if model_name == "Food" else "consumed_at"
            schema_editor.execute(f"UPDATE {table} SET created_at = {created_at}")
            schema_editor.execute(f"ALTER TABLE {table} ALTER COLUMN created_at SET NOT NULL")

        meal_entry = apps.get_model("nutrition", "MealEntry")
        index = meal_entry._meta.indexes[0]
        constraints = connection.introspection.get_constraints(cursor, meal_entry._meta.db_table)
        if index.name not in constraints:
            schema_editor.add_index(meal_entry, index)


class Migration(migrations.Migration):
    dependencies = [("nutrition", "0001_initial")]
    operations = [
        migrations.RunPython(reconcile_legacy_schema, migrations.RunPython.noop),
        migrations.AlterField(
            model_name="mealentry",
            name="quantity_grams",
            field=models.DecimalField(
                max_digits=8,
                decimal_places=2,
                validators=[MinValueValidator(Decimal("0.01"))],
            ),
        ),
    ]
