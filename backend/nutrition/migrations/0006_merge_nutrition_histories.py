"""Join the two released Nutrition histories without changing tables or data."""

from django.db import migrations


class Migration(migrations.Migration):
    dependencies = [
        ("nutrition", "0005_food_favorites"),
        ("nutrition", "0002_reconcile_legacy_schema"),
    ]

    operations = []
