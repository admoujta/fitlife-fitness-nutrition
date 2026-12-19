from django.urls import path

from .views import GoalsView
from .tracking_views import AnalyticsView, TargetsView, WaterListCreateView, WaterDetailView, WeightListCreateView, WeightDetailView

urlpatterns = [
    path("goals/", GoalsView.as_view(), name="progress-goals"),
    path("analytics/", AnalyticsView.as_view(), name="progress-analytics"),
    path("targets/", TargetsView.as_view(), name="tracking-targets"),
    path("water/", WaterListCreateView.as_view(), name="water-list"),
    path("water/<int:pk>/", WaterDetailView.as_view(), name="water-detail"),
    path("weight/", WeightListCreateView.as_view(), name="weight-list"),
    path("weight/<int:pk>/", WeightDetailView.as_view(), name="weight-detail"),
]
