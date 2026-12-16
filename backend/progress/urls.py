from django.urls import path

from .views import GoalsView

urlpatterns = [
    path("goals/", GoalsView.as_view(), name="progress-goals"),
]
