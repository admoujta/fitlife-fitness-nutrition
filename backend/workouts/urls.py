from django.urls import path

from .views import (ExerciseDetailView, ExerciseFavoriteView, ExerciseHistoryView, ExerciseListView, SessionDetailView,
                    SessionListCreateView, SessionSetCreateView, WorkoutSetDetailView,
                    WorkoutSummaryView)

app_name = "workouts"
urlpatterns = [
    path("exercises/", ExerciseListView.as_view(), name="exercise-list"),
    path("exercises/<int:pk>/", ExerciseDetailView.as_view(), name="exercise-detail"),
    path("exercises/<int:pk>/favorite/", ExerciseFavoriteView.as_view(), name="exercise-favorite"),
    path("exercises/<int:pk>/history/", ExerciseHistoryView.as_view(), name="exercise-history"),
    path("sessions/", SessionListCreateView.as_view(), name="session-list-create"),
    path("sessions/<int:pk>/", SessionDetailView.as_view(), name="session-detail"),
    path("sessions/<int:session_id>/sets/", SessionSetCreateView.as_view(), name="session-set-create"),
    path("sets/<int:pk>/", WorkoutSetDetailView.as_view(), name="set-detail"),
    path("summary/", WorkoutSummaryView.as_view(), name="summary"),
]
