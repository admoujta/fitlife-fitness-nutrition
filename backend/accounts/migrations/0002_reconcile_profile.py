"""Some development databases recorded 0001 for the older accounts_profile model."""

from django.db import migrations


def ensure_profile_table(apps, schema_editor):
    profile = apps.get_model("accounts", "UserProfile")
    table = profile._meta.db_table
    connection = schema_editor.connection
    with connection.cursor() as cursor:
        db = connection.introspection
        if table in db.table_names(cursor):
            columns = {field.name for field in db.get_table_description(cursor, table)}
            missing = {field.column for field in profile._meta.local_fields} - columns
            constraints = db.get_constraints(cursor, table).values()
            unique = any(c["unique"] and c["columns"] == ["user_id"] for c in constraints)
            if missing or not unique:
                raise RuntimeError(f"Unexpected {table} schema. Check columns and uniqueness of user_id.")
            return
    # Never rename or repurpose the old table. Its height and weight fields
    # have no equivalent in UserProfile. Profile defaults work for legacy users.
    schema_editor.create_model(profile)


class Migration(migrations.Migration):
    dependencies = [("accounts", "0001_initial")]
    operations = [migrations.RunPython(ensure_profile_table, migrations.RunPython.noop)]
