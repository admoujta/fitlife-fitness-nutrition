from decimal import Decimal, ROUND_HALF_UP


def nutrition_for_quantity(per_100g, quantity_grams):
    value = Decimal(str(per_100g)) * Decimal(str(quantity_grams)) / Decimal("100")
    return value.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
