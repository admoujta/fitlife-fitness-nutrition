import json
from pathlib import Path

from django.core.management.base import BaseCommand

from nutrition.models import Food


class Command(BaseCommand):
    help = "Import verified USDA SR Legacy foods, preserving existing nutritional values."

    def handle(self, *args, **options):
        path = Path(__file__).resolve().parents[2] / "data" / "reference_foods.json"
        foods = json.loads(path.read_text(encoding="utf-8"))
        created = 0
        for record in foods:
            name = record["name"]
            defaults = {key: value for key, value in record.items() if key != "name"}
            food, new = Food.objects.get_or_create(name=name, defaults=defaults)
            created += new
            if not food.display_name_fr:
                Food.objects.filter(pk=food.pk, display_name_fr="").update(display_name_fr=record["display_name_fr"])
            # Existing numeric values may come from an earlier reference or an
            # administrator; do not relabel those values as the new source.
        self.stdout.write(self.style.SUCCESS(f"Created {created} reference foods from {len(foods)} USDA records."))
