from django.contrib import admin
from django.urls import include, path

from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
)

from core.views import health, current_user
from accounts.views import profile
from accounts.reminders import reminders


urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/nutrition/", include("nutrition.urls")),
    path("api/workouts/", include("workouts.urls")),
    path("api/progress/", include("progress.urls")),
    path("api/auth/", include("accounts.urls")),
    path("api/profile/reminders/", reminders, name="reminders"),
    path("api/profile/", profile, name="profile"),

    path(
        "api/health/",
        health,
        name="health",
    ),

    path(
        "api/auth/token/",
        TokenObtainPairView.as_view(),
        name="token_obtain_pair",
    ),

    path(
        "api/auth/token/refresh/",
        TokenRefreshView.as_view(),
        name="token_refresh",
    ),

    path(
        "api/auth/me/",
        current_user,
        name="current_user",
    ),
]
