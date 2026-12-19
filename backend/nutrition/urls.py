from .scans import ScansView
from django.urls import path
from .views import FoodListView, FoodDetailView, MealEntryListCreateView, MealEntryDetailView, DailyNutritionSummaryView, RecentFoodView, FavoriteFoodListView, FavoriteFoodView

app_name = "nutrition"
urlpatterns = [
    path("scans/", ScansView.as_view(), name="scans"),
    path("foods/", FoodListView.as_view(), name="food-list"),
    path("foods/recent/", RecentFoodView.as_view(), name="food-recent"),
    path("foods/favorites/", FavoriteFoodListView.as_view(), name="food-favorites"),
    path("foods/<int:pk>/favorite/", FavoriteFoodView.as_view(), name="food-favorite"),
    path("foods/<int:pk>/", FoodDetailView.as_view(), name="food-detail"),
    path("entries/", MealEntryListCreateView.as_view(), name="entry-list-create"),
    path("entries/<int:pk>/", MealEntryDetailView.as_view(), name="entry-detail"),
    path("summary/", DailyNutritionSummaryView.as_view(), name="daily-summary"),
]
