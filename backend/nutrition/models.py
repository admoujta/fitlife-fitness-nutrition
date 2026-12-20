from decimal import Decimal

from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models


class Food(models.Model):
    # Existing reference foods remain public to signed-in users.
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True,
                              on_delete=models.CASCADE, related_name="private_foods")

    @classmethod
    def visible_to(cls, user):
        return cls.objects.filter(models.Q(owner__isnull=True) | models.Q(owner=user))

    name = models.CharField(max_length=150, unique=True)
    display_name_fr = models.CharField(max_length=150, blank=True, default="")
    source_reference = models.CharField(max_length=120, blank=True, default="")
    calories_per_100g = models.DecimalField(max_digits=8, decimal_places=2, validators=[MinValueValidator(0)])
    protein_per_100g = models.DecimalField(max_digits=8, decimal_places=2, default=0, validators=[MinValueValidator(0)])
    carbs_per_100g = models.DecimalField(max_digits=8, decimal_places=2, default=0, validators=[MinValueValidator(0)])
    fat_per_100g = models.DecimalField(max_digits=8, decimal_places=2, default=0, validators=[MinValueValidator(0)])
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name


class MealEntry(models.Model):
    class MealType(models.TextChoices):
        BREAKFAST = "breakfast", "Breakfast"
        LUNCH = "lunch", "Lunch"
        DINNER = "dinner", "Dinner"
        SNACK = "snack", "Snack"

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="nutrition_entries")
    food = models.ForeignKey(Food, on_delete=models.PROTECT, related_name="meal_entries")
    meal_type = models.CharField(max_length=12, choices=MealType.choices)
    quantity_grams = models.DecimalField(
        max_digits=8, decimal_places=2, validators=[MinValueValidator(Decimal("0.01"))]
    )
    consumed_at = models.DateTimeField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-consumed_at", "-id"]
        indexes = [
            models.Index(fields=["user", "consumed_at"], name="nutrition_m_user_id_2e57f2_idx")
        ]

    def __str__(self):
        return f"{self.food.name} ({self.quantity_grams} g)"


class FoodFavorite(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="food_favorites")
    food = models.ForeignKey(Food, on_delete=models.CASCADE, related_name="favorited_by")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["user", "food"], name="nutrition_unique_food_favorite"),
        ]


class ProductCache(models.Model):
    barcode = models.CharField(primary_key=True, max_length=14)
    product = models.JSONField(null=True)
    expires_at = models.DateTimeField()


class LookupBudget(models.Model):
    # One rolling window shared across API processes using this PostgreSQL database.
    requests = models.JSONField(default=list)


class ProductScan(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="scans")
    barcode = models.CharField(max_length=14)
    product = models.JSONField()
    food = models.OneToOneField(Food, null=True, on_delete=models.CASCADE)
    scanned_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["user", "barcode"], name="unique_scan_per_account")
        ]
        ordering = ["-scanned_at"]
