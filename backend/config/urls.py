from drf_spectacular.views import SpectacularJSONAPIView, SpectacularSwaggerView
from core.operations import maintenance, ready
from django.contrib import admin
from django.urls import include, path

from core.security import Login, Logout, Refresh
from accounts.recovery import preferences, sleep_day, sleep_list

from core.views import health, current_user
from accounts.views import profile
from accounts.reminders import reminders


urlpatterns = [
    path("api/schema/", SpectacularJSONAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger"),
    path("api/ready/", ready, name="ready"),
    path("api/internal/purge/", maintenance),
    path("api/preferences/", preferences),
    path("api/sleep/", sleep_list),
    path("api/sleep/<str:day>/", sleep_day),
    path("api/auth/logout/", Logout.as_view()),
    path("admin/", admin.site.urls),
    path("api/ai/", include("intelligence.urls")),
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
        Login.as_view(),
        name="token_obtain_pair",
    ),

    path(
        "api/auth/token/refresh/",
        Refresh.as_view(),
        name="token_refresh",
    ),

    path(
        "api/auth/me/",
        current_user,
        name="current_user",
    ),
]
