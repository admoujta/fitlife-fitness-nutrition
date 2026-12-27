from datetime import UTC, datetime, time, timedelta
from decimal import Decimal

from django.db.models import Count, F, Q, Sum
from django.db.models.functions import TruncDate, TruncWeek
from django.utils import timezone

from accounts.models import SleepEntry
from nutrition.models import MealEntry
from nutrition.nutrition_calculations import nutrition_for_quantity
from workouts.models import WorkoutSession

from .models import WaterEntry, WeightEntry


MACROS = ("protein", "carbs", "fat")


def milestones(user, today):
    completed = WorkoutSession.objects.filter(user=user, status=WorkoutSession.Status.COMPLETED)
    activity = completed.aggregate(
        sessions=Count("id"),
        recent_days=Count(
            TruncDate("ended_at", tzinfo=UTC), distinct=True,
            filter=Q(ended_at__date__range=(today - timedelta(days=6), today)),
        ),
    )
    count = activity["sessions"]
    # Only ISO weeks from the last goal change are eligible, including its week.
    eligible = completed.filter(
        user__progress_goal__weekly_workout_target__gt=0,
        ended_at__gte=TruncWeek("user__progress_goal__updated_at", tzinfo=UTC),
    )
    achieved = eligible.order_by().values(week=TruncWeek("ended_at", tzinfo=UTC)).annotate(
        sessions=Count("id")
    ).filter(sessions__gte=F("user__progress_goal__weekly_workout_target")).exists()
    return {
        "first_workout": count >= 1, "five_workouts": count >= 5, "ten_workouts": count >= 10,
        "first_meal": MealEntry.objects.filter(user=user).exists(),
        "weekly_goal": achieved, "active_week": activity["recent_days"] >= 3,
    }


def summarize(days):
    def readings(key):
        return [day[key] for day in days if day[key] is not None]

    recorded = readings("calories")
    total = sum(recorded, Decimal("0"))
    water = [day["water_ml"] for day in days if day["water_ml"]]
    sleep = readings("sleep_minutes")
    weight = readings("weight_kg")
    volume = readings("volume_kg")
    reps = readings("reps")
    timed = readings("set_seconds")
    return {
        "start": days[0]["date"], "end": days[-1]["date"],
        **{name: sum(day[name] for day in days) for name in MACROS},
        "recorded_days": len(recorded),
        "active_days": sum(bool(day["meal_count"] or day["workouts"] or day["water_ml"]) for day in days),
        "total_calories": total,
        "average_calories": total / len(recorded) if recorded else None,
        "completed_sessions": sum(day["workouts"] for day in days),
        "total_duration_minutes": round(sum(day["workout_seconds"] for day in days) / 60, 1),
        "sets": sum(day["sets"] for day in days),
        "reps": sum(reps) if reps else None,
        "volume_kg": sum(volume) if volume else None,
        "set_seconds": sum(timed) if timed else None,
        "water_ml": sum(day["water_ml"] for day in days),
        "water_days": len(water),
        "average_water_ml": sum(water) / len(water) if water else None,
        "sleep_nights": len(sleep),
        "average_sleep_minutes": sum(sleep) / len(sleep) if sleep else None,
        "weight_days": len(weight),
        "average_weight_kg": sum(weight) / len(weight) if weight else None,
    }


def activity_analytics(user, period, through=None):
    today = timezone.now().astimezone(UTC).date()
    end = (through or today) + timedelta(days=1)
    start = end - timedelta(days=2 * period)
    start_at = datetime.combine(start, time.min, UTC)
    end_at = datetime.combine(end, time.min, UTC)
    days = {
        start + timedelta(days=i): {
            **dict.fromkeys(MACROS, Decimal("0")), "calories": None, "meal_count": 0,
            "workouts": 0, "workout_seconds": 0, "water_ml": 0, "sets": 0,
            "reps": None, "volume_kg": None, "set_seconds": None,
            "sleep_minutes": None, "weight_kg": None,
        }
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
    ).order_by().values("id", "started_at", "ended_at").annotate(
        set_count=Count("sets"), reps=Sum("sets__reps"), set_seconds=Sum("sets__duration_seconds"),
        volume_kg=Sum(F("sets__weight_kg") * F("sets__reps")),
    )
    for session in sessions.iterator():
        # Group by session first: its wall time must not be repeated for each set.
        day = days[session["ended_at"].astimezone(UTC).date()]
        day["workouts"] += 1
        day["workout_seconds"] += (session["ended_at"] - session["started_at"]).total_seconds()
        day["sets"] += session["set_count"]
        for key in ("reps", "volume_kg", "set_seconds"):
            if session[key] is not None:
                day[key] = (day[key] or 0) + session[key]

    water = WaterEntry.objects.filter(user=user, date__gte=start, date__lt=end).order_by().values("date").annotate(total=Sum("amount_ml"))
    for row in water:
        days[row["date"]]["water_ml"] = row["total"]

    dates = {"user": user, "date__gte": start, "date__lt": end}
    for date, kg in WeightEntry.objects.filter(**dates).order_by().values_list("date", "weight_kg"):
        days[date]["weight_kg"] = kg
    for night in SleepEntry.objects.filter(**dates).order_by().only("date", "bedtime", "wake_time"):
        days[night.date]["sleep_minutes"] = night.duration_minutes

    series = [{"date": date.isoformat(), **values} for date, values in days.items()]
    current = series[period:]
    return {
        "period": period, "daily": current, "totals": summarize(current), "previous": summarize(series[:period]),
        "milestones": milestones(user, today),
        "first_name": user.first_name.strip(),
    }
