from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import Throttled

from .models import RequestBudget

DAILY_LIMIT = 20
GLOBAL_LIMIT = 100
DAY = 86400


def remaining(user):
    """Informative only. The authoritative check takes place under a row lock."""
    key = f"user:{user.pk}"
    window = timezone.now().timestamp() - DAY
    used = {
        budget.scope: sum(ts > window for ts in budget.attempts)
        for budget in RequestBudget.objects.filter(scope__in=["global", key])
    }
    return max(0, min(DAILY_LIMIT - used.get(key, 0), GLOBAL_LIMIT - used.get("global", 0)))


@transaction.atomic
def reserve(user):
    # Charge failed provider calls too. Deleting an analysis cannot recover quota.
    for key, limit in (("global", GLOBAL_LIMIT), (f"user:{user.pk}", DAILY_LIMIT)):
        budget, _ = RequestBudget.objects.select_for_update().get_or_create(
            scope=key, defaults={"user": user if key != "global" else None},
        )
        now = timezone.now().timestamp()
        attempts = [stamp for stamp in budget.attempts if stamp > now - DAY]
        if len(attempts) >= limit:
            raise Throttled(wait=attempts[0] + DAY - now)
        if key != "global" and len(attempts) >= 4 and attempts[-4] > now - 60:
            raise Throttled(wait=attempts[-4] + 60 - now)
        budget.attempts = [*attempts, now]
        budget.save(update_fields=["attempts"])
