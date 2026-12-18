from django.contrib import admin
from .models import Exercise, WorkoutSession, WorkoutSet


@admin.register(Exercise)
class ExerciseAdmin(admin.ModelAdmin):
    list_display = ("name", "muscle_group", "equipment")
    list_filter = ("muscle_group",)
    search_fields = ("name", "description")


class WorkoutSetInline(admin.TabularInline):
    model = WorkoutSet
    extra = 0


@admin.register(WorkoutSession)
class WorkoutSessionAdmin(admin.ModelAdmin):
    list_display = ("title", "user", "status", "started_at", "ended_at")
    list_filter = ("status",)
    search_fields = ("title", "user__username")
    inlines = (WorkoutSetInline,)
