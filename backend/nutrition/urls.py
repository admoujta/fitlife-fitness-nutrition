from django.urls import path
from .views import FoodListView, FoodDetailView, MealEntryListCreateView, MealEntryDetailView, DailyNutritionSummaryView

app_name = "nutrition"
urlpatterns = [
    path("foods/", FoodListView.as_view(), name="food-list"),
    path("foods/<int:pk>/", FoodDetailView.as_view(), name="food-detail"),
    path("entries/", MealEntryListCreateView.as_view(), name="entry-list-create"),
    path("entries/<int:pk>/", MealEntryDetailView.as_view(), name="entry-detail"),
    path("summary/", DailyNutritionSummaryView.as_view(), name="daily-summary"),
]
