
"""
FitLife — Fitness & Nutrition
Backend Configuration

Framework: Django 5.2
API: Django REST Framework
Database: PostgreSQL
"""

from datetime import timedelta
from pathlib import Path

import certifi
import environ
from django.core.exceptions import ImproperlyConfigured
from corsheaders.defaults import default_headers


# ============================================================
# 1. BASE DIRECTORY
# ============================================================

BASE_DIR = Path(__file__).resolve().parent.parent


# ============================================================
# 2. ENVIRONMENT VARIABLES
# ============================================================

env = environ.Env()
render_hostname = env("RENDER_EXTERNAL_HOSTNAME", default="")
on_vercel = env.bool("VERCEL", default=False)
if not render_hostname and not on_vercel:
    environ.Env.read_env(BASE_DIR / ".env")


def read_secret(name, *, default=None):
    value = env(name, default=default)
    if (
        not value
        or len(value) < 50
        or len(set(value)) < 5
        or value.startswith("django-insecure-")
    ):
        raise ImproperlyConfigured(f"{name} must contain a strong generated key.")
    return value


DEBUG = env.bool("DEBUG", default=False)
if (render_hostname or on_vercel) and DEBUG:
    raise ImproperlyConfigured("DEBUG must be False on Render and Vercel.")
SECRET_KEY = read_secret("DJANGO_SECRET_KEY")
ALLOWED_HOSTS = env.list(
    "ALLOWED_HOSTS",
    default=["localhost", "127.0.0.1", "[::1]"] if DEBUG else [],
)
platform_hosts = [render_hostname]
if on_vercel:
    platform_hosts.extend([
        env("VERCEL_PROJECT_PRODUCTION_URL", default=""),
        env("VERCEL_URL", default=""),
    ])
for hostname in platform_hosts:
    if hostname and hostname not in ALLOWED_HOSTS:
        ALLOWED_HOSTS.append(hostname)
if not ALLOWED_HOSTS or "*" in ALLOWED_HOSTS:
    raise ImproperlyConfigured("Set ALLOWED_HOSTS to an explicit list of hosts.")

SECURE_SSL_REDIRECT = not DEBUG
SESSION_COOKIE_SECURE = not DEBUG
CSRF_COOKIE_SECURE = not DEBUG
SECURE_HSTS_SECONDS = 0 if DEBUG else 3600
SECURE_HSTS_INCLUDE_SUBDOMAINS = not DEBUG

# Enable only behind a trusted proxy that replaces X-Forwarded-Proto.
if not DEBUG and env.bool("TRUST_PROXY_SSL_HEADER", default=on_vercel):
    SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")


# ============================================================
# 3. INSTALLED APPLICATIONS
# ============================================================

INSTALLED_APPS = [
    # Django
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",

    # Third-party
    "rest_framework",
    "corsheaders",

    # FitLife
    "core",
    "intelligence",
    "accounts.apps.AccountsConfig",
    "nutrition.apps.NutritionConfig",
    "workouts.apps.WorkoutsConfig",
    "progress.apps.ProgressConfig",
]


# ============================================================
# 4. MIDDLEWARE
# ============================================================

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",

    # CORS — Expo Web / React Native Web
    "corsheaders.middleware.CorsMiddleware",
    "core.operations.ApiErrors",
    "core.security.ApiProtection",
    "whitenoise.middleware.WhiteNoiseMiddleware",

    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]


# Une origine CORS ne comprend pas le chemin du projet GitHub Pages.
CORS_ALLOWED_ORIGINS = [
    "http://localhost:8081",
    "http://127.0.0.1:8081",
] if DEBUG else ["https://admoujta.github.io"]

CORS_ALLOW_HEADERS = (*default_headers, "if-none-match")
CORS_ALLOW_ALL_ORIGINS = False
CSRF_TRUSTED_ORIGINS = [] if DEBUG else ["https://admoujta.github.io"]


# ============================================================
# 5. URL CONFIGURATION
# ============================================================

ROOT_URLCONF = "config.urls"


# ============================================================
# 6. TEMPLATES
# ============================================================

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.debug",
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

WSGI_APPLICATION = "config.wsgi.application"


# ============================================================
# 7. DATABASE — POSTGRESQL
# ============================================================

database_url = env("DATABASE_URL")
if not database_url.startswith(("postgres://", "postgresql://")):
    raise ImproperlyConfigured("DATABASE_URL must be a PostgreSQL connection URL.")

try:
    database = env.db_url_config(database_url)
except ValueError:
    raise ImproperlyConfigured("DATABASE_URL is malformed.") from None
if not database["NAME"]:
    raise ImproperlyConfigured("DATABASE_URL must include a database name.")

host = database.get("HOST", "")
if (render_hostname or on_vercel) and not host.endswith(".neon.tech"):
    raise ImproperlyConfigured("Render and Vercel require a Neon DATABASE_URL.")
if host.endswith(".neon.tech"):
    # Verify the Neon proxy certificate on both direct and pooled connections.
    database.setdefault("OPTIONS", {}).update(
        sslmode="verify-full",
        sslrootcert=certifi.where(),
        channel_binding="require",
        connect_timeout=10,
    )
    if host.split(".")[0].endswith("-pooler"):
        database["DISABLE_SERVER_SIDE_CURSORS"] = True

if on_vercel:
    # Release the pooled connection at the end of each serverless request.
    if not host.split(".")[0].endswith("-pooler"):
        raise ImproperlyConfigured("Vercel requires a pooled Neon DATABASE_URL.")
    database["CONN_MAX_AGE"] = 0

DATABASES = {"default": database}


# ============================================================
# 8. PASSWORD VALIDATION
# ============================================================

AUTH_PASSWORD_VALIDATORS = [
    {
        "NAME": (
            "django.contrib.auth.password_validation."
            "UserAttributeSimilarityValidator"
        ),
    },
    {
        "NAME": (
            "django.contrib.auth.password_validation."
            "MinimumLengthValidator"
        ),
    },
    {
        "NAME": (
            "django.contrib.auth.password_validation."
            "CommonPasswordValidator"
        ),
    },
    {
        "NAME": (
            "django.contrib.auth.password_validation."
            "NumericPasswordValidator"
        ),
    },
]


# ============================================================
# 9. INTERNATIONALIZATION
# ============================================================

LANGUAGE_CODE = "en-us"

TIME_ZONE = "UTC"

USE_I18N = True

USE_TZ = True


# ============================================================
# 10. STATIC FILES
# ============================================================

STATIC_URL = "/static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
if not DEBUG:
    STORAGES = {
        "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
        "staticfiles": {"BACKEND": "whitenoise.storage.CompressedManifestStaticFilesStorage"},
    }

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"


# ============================================================
# 11. DJANGO REST FRAMEWORK
# ============================================================

VERCEL_EDGE = on_vercel
DATA_UPLOAD_MAX_MEMORY_SIZE = 2100000
REST_FRAMEWORK = {
    "DEFAULT_THROTTLE_CLASSES": ["rest_framework.throttling.UserRateThrottle"],
    "DEFAULT_THROTTLE_RATES": {"user": "600/min"},
    "NUM_PROXIES": 1 if on_vercel else 0,
    "DEFAULT_RENDERER_CLASSES": [
        "rest_framework.renderers.JSONRenderer",
    ],

    "DEFAULT_AUTHENTICATION_CLASSES": [
        "rest_framework_simplejwt.authentication.JWTAuthentication",
        "rest_framework.authentication.SessionAuthentication",
    ],

    "DEFAULT_PERMISSION_CLASSES": [
        "rest_framework.permissions.IsAuthenticated",
    ],
}


if DEBUG:
    REST_FRAMEWORK["DEFAULT_RENDERER_CLASSES"].append(
        "rest_framework.renderers.BrowsableAPIRenderer"
    )

SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(minutes=15),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=1),
    "AUTH_HEADER_TYPES": ("Bearer",),
    "SIGNING_KEY": read_secret(
        "DJANGO_JWT_SIGNING_KEY", default=SECRET_KEY if DEBUG else None
    ),
    "ROTATE_REFRESH_TOKENS": False,
}

if not DEBUG and SIMPLE_JWT["SIGNING_KEY"] == SECRET_KEY:
    raise ImproperlyConfigured("Use separate Django and JWT signing keys.")

CRON_SECRET = env("CRON_SECRET", default="")
if CRON_SECRET:
    read_secret("CRON_SECRET")
    if CRON_SECRET in (SECRET_KEY, SIMPLE_JWT["SIGNING_KEY"]):
        raise ImproperlyConfigured("Use a separate cron credential.")

# No raw paths, query strings, headers, request bodies or exceptions in production logs.
if not DEBUG:
    LOGGING = {
        "version": 1,
        "disable_existing_loggers": False,
        "handlers": {"discard": {"class": "logging.NullHandler"}, "console": {"class": "logging.StreamHandler"}},
        "loggers": {
            "django.request": {"handlers": ["discard"], "propagate": False},
            "django.security": {"handlers": ["discard"], "propagate": False},
            "fitlife": {"handlers": ["console"], "level": "ERROR", "propagate": False},
        },
    }

INSTALLED_APPS += ["drf_spectacular", "drf_spectacular_sidecar"]
REST_FRAMEWORK["DEFAULT_SCHEMA_CLASS"] = "drf_spectacular.openapi.AutoSchema"
SPECTACULAR_SETTINGS = {
    "TITLE": "FitLife API",
    "VERSION": "4.0.0",
    "DESCRIPTION": "JWT Bearer. 400 validation, 401 session, 404 ressource inaccessible, 429 limite. "
                   "Les opérations d’écriture modifient la base active. Utiliser un compte de test.",
    "SCHEMA_PATH_PREFIX": "/api",
    "COMPONENT_SPLIT_REQUEST": True,
    "ENUM_NAME_OVERRIDES": {"LevelEnum": "workouts.models.ExerciseGuide.Level"},
    "SERVE_INCLUDE_SCHEMA": False,
    "SERVE_PERMISSIONS": ["rest_framework.permissions.AllowAny" if DEBUG else "rest_framework.permissions.IsAdminUser"],
    "SWAGGER_UI_DIST": "SIDECAR",
    "SWAGGER_UI_FAVICON_HREF": "SIDECAR",
    "SWAGGER_UI_SETTINGS": {"persistAuthorization": False, "validatorUrl": None, "filter": True},
}
