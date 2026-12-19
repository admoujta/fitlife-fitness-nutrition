from datetime import UTC, datetime, time, timedelta
from decimal import Decimal

from django.db.models import Count, Sum
from django.db.models.functions import TruncWeek
from django.utils import timezone

from nutrition.models import MealEntry
from nutrition.nutrition_calculations import nutrition_for_quantity
from workouts.models import WorkoutSession

from .models import Goal, WaterEntry


MACROS = ("protein", "carbs", "fat")


def milestones(user, today):
    completed = WorkoutSession.objects.filter(user=user, status=WorkoutSession.Status.COMPLETED)
    count = completed.count()
    goal = Goal.objects.filter(user=user).first()
    achieved = False
    if goal and goal.weekly_workout_target:
        weeks = completed.filter(ended_at__date__gte=goal.updated_at.date() - timedelta(days=goal.updated_at.weekday()))
        achieved = weeks.order_by().values(week=TruncWeek("ended_at", tzinfo=UTC)).annotate(
            sessions=Count("id")
        ).filter(sessions__gte=goal.weekly_workout_target).exists()
    active = completed.filter(ended_at__date__range=(today - timedelta(days=6), today))
    return {
        "first_workout": count >= 1, "five_workouts": count >= 5, "ten_workouts": count >= 10,
        "first_meal": MealEntry.objects.filter(user=user).exists(),
        "weekly_goal": achieved, "active_week": active.dates("ended_at", "day").count() >= 3,
    }


def summarize(days):
    recorded = [day["calories"] for day in days if day["calories"] is not None]
    total = sum(recorded, Decimal("0"))
    return {
        **{name: sum(day[name] for day in days) for name in MACROS},
        "recorded_days": len(recorded),
        "active_days": sum(bool(day["meal_count"] or day["workouts"] or day["water_ml"]) for day in days),
        "total_calories": total,
        "average_calories": total / len(recorded) if recorded else None,
        "completed_sessions": sum(day["workouts"] for day in days),
        "total_duration_minutes": round(sum(day["workout_seconds"] for day in days) / 60, 1),
        "water_ml": sum(day["water_ml"] for day in days),
    }


def activity_analytics(user, period):
    today = timezone.now().astimezone(UTC).date()
    start = today - timedelta(days=2 * period - 1)
    end = today + timedelta(days=1)
    start_at = datetime.combine(start, time.min, UTC)
    end_at = datetime.combine(end, time.min, UTC)
    days = {
        start + timedelta(days=i): {**dict.fromkeys(MACROS, Decimal("0")), "calories": None, "meal_count": 0, "workouts": 0, "workout_seconds": 0, "water_ml": 0}
        for i in range(2 * period)
    }

    meals = MealEntry.objects.filter(user=user, consumed_at__gte=start_at, consumed_at__lt=end_at).order_by().values_list(
        "consumed_at", "quantity_grams", "food__calories_per_100g", *(f"food__{name}_per_100g" for name in MACROS)
    )
    for consumed_at, grams, rate, *rates in meals.iterator():
        day = days[consumed_at.astimezone(UTC).date()]
        day["calories"] = (day["calories"] or Decimal("0")) + nutrition_for_quantity(rate, grams)
        for name, per_100g in zip(MACROS, rates):
            day[name] += nutrition_for_quantity(per_100g, grams)
        day["meal_count"] += 1

    sessions = WorkoutSession.objects.filter(
        user=user, status=WorkoutSession.Status.COMPLETED, ended_at__gte=start_at, ended_at__lt=end_at,
    ).order_by().values_list("started_at", "ended_at")
    for started_at, ended_at in sessions.iterator():
        day = days[ended_at.astimezone(UTC).date()]
        day["workouts"] += 1
        day["workout_seconds"] += (ended_at - started_at).total_seconds()

    water = WaterEntry.objects.filter(user=user, date__gte=start, date__lt=end).order_by().values("date").annotate(total=Sum("amount_ml"))
    for row in water:
        days[row["date"]]["water_ml"] = row["total"]

    series = [{"date": date.isoformat(), **values} for date, values in days.items()]
    current = series[period:]
    return {
        "period": period, "daily": current, "totals": summarize(current), "previous": summarize(series[:period]),
        "milestones": milestones(user, today),
        "first_name": user.first_name.strip(),
    }
