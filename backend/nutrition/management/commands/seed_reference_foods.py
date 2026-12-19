from django.core.management.base import BaseCommand

from nutrition.models import Food


# USDA Standard Reference, edible portion per 100 g. Source reports are in docs/api.md.
# name, kcal, protein, carbohydrate, fat
REFERENCE_FOODS = (
    ("Apple, raw, with skin", "52", "0.26", "13.81", "0.17"),
    ("Banana, raw", "89", "1.09", "22.84", "0.33"),
    ("Egg, whole, hard-boiled", "155", "12.58", "1.12", "10.61"),
    ("Rice, white, long-grain, enriched, cooked", "130", "2.69", "28.17", "0.28"),
)


class Command(BaseCommand):
    help = "Add a small USDA reference food catalogue while preserving existing foods."

    def handle(self, *args, **options):
        created = 0
        for name, calories, protein, carbs, fat in REFERENCE_FOODS:
            _, new = Food.objects.get_or_create(
                name=name,
                defaults={
                    "calories_per_100g": calories,
                    "protein_per_100g": protein,
                    "carbs_per_100g": carbs,
                    "fat_per_100g": fat,
                },
            )
            created += new
        self.stdout.write(self.style.SUCCESS(f"Created {created} reference foods; existing foods preserved."))
