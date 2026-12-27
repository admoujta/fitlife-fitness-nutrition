import os
import runpy
import secrets
from pathlib import Path
from unittest.mock import patch

from django.conf import settings
from django.core.exceptions import ImproperlyConfigured
from django.test import SimpleTestCase


class EnvironmentSettingsTests(SimpleTestCase):
    def load_settings(self, missing=(), **overrides):
        values = {
            "ALLOWED_HOSTS": "api.fitlife.example",
            "DATABASE_URL": "postgresql://fitlife@localhost:5433/fitlife",
            "DJANGO_SECRET_KEY": secrets.token_urlsafe(48),
            "DJANGO_JWT_SIGNING_KEY": secrets.token_urlsafe(48),
            **overrides,
        }
        for name in missing:
            values.pop(name)
        with patch.dict(os.environ, values, clear=True), patch("environ.Env.read_env"):
            return runpy.run_path(str(Path(settings.BASE_DIR) / "config" / "settings.py"))

    def test_render_uses_specific_hostname_tls_and_pooled_cursor_settings(self):
        host = "fitlife-test.onrender.com"
        config = self.load_settings(
            ("ALLOWED_HOSTS",),
            RENDER_EXTERNAL_HOSTNAME=host,
            TRUST_PROXY_SSL_HEADER="True",
            DATABASE_URL="postgresql://role@ep-demo-pooler.eu-central-1.aws.neon.tech/fitlife?sslmode=disable",
        )
        self.assertEqual(config["ALLOWED_HOSTS"], [host])
        self.assertEqual(config["CSRF_TRUSTED_ORIGINS"], ["https://admoujta.github.io"])
        self.assertTrue(config["CSRF_COOKIE_SECURE"])
        self.assertIn("whitenoise.middleware.WhiteNoiseMiddleware", config["MIDDLEWARE"])
        self.assertEqual(config["STORAGES"]["staticfiles"]["BACKEND"],
                         "whitenoise.storage.CompressedManifestStaticFilesStorage")
        db = config["DATABASES"]["default"]
        self.assertTrue(db["DISABLE_SERVER_SIDE_CURSORS"])
        self.assertEqual(db["OPTIONS"]["sslmode"], "verify-full")
        self.assertTrue(Path(db["OPTIONS"]["sslrootcert"]).is_file())
        self.assertEqual(db["OPTIONS"]["channel_binding"], "require")

    def test_render_rejects_debug_and_local_database(self):
        host = "fitlife-test.onrender.com"
        with self.assertRaisesRegex(ImproperlyConfigured, "DEBUG"):
            self.load_settings(RENDER_EXTERNAL_HOSTNAME=host, DEBUG="True")
        with self.assertRaisesRegex(ImproperlyConfigured, "Neon"):
            self.load_settings(RENDER_EXTERNAL_HOSTNAME=host)

    def test_direct_neon_migration_connection_and_docker_are_distinct(self):
        config = self.load_settings(
            DATABASE_URL="postgresql://role@ep-demo.eu-central-1.aws.neon.tech/fitlife"
        )
        direct = config["DATABASES"]["default"]
        self.assertEqual(direct["OPTIONS"]["sslmode"], "verify-full")
        self.assertFalse(direct.get("DISABLE_SERVER_SIDE_CURSORS", False))
        local = self.load_settings(DEBUG="True")["DATABASES"]["default"]
        self.assertNotIn("sslmode", local.get("OPTIONS", {}))

    def test_production_defaults(self):
        config = self.load_settings()

        self.assertFalse(config["DEBUG"])
        self.assertTrue(config["SECURE_SSL_REDIRECT"])
        self.assertTrue(config["SESSION_COOKIE_SECURE"])
        self.assertTrue(config["CSRF_COOKIE_SECURE"])
        self.assertGreater(config["SECURE_HSTS_SECONDS"], 0)
        self.assertNotIn("SECURE_PROXY_SSL_HEADER", config)
        self.assertEqual(config["ALLOWED_HOSTS"], ["api.fitlife.example"])
        self.assertEqual(
            config["DATABASES"]["default"]["ENGINE"],
            "django.db.backends.postgresql",
        )
        self.assertEqual(config["REST_FRAMEWORK"]["DEFAULT_RENDERER_CLASSES"], [
            "rest_framework.renderers.JSONRenderer",
        ])
        self.assertNotEqual(config["SIMPLE_JWT"]["SIGNING_KEY"], config["SECRET_KEY"])

    def test_development_can_use_local_http_and_django_key(self):
        config = self.load_settings(
            ("DJANGO_JWT_SIGNING_KEY", "ALLOWED_HOSTS"),
            DEBUG="True",
        )

        self.assertFalse(config["SECURE_SSL_REDIRECT"])
        self.assertIn("localhost", config["ALLOWED_HOSTS"])
        self.assertEqual(config["SIMPLE_JWT"]["SIGNING_KEY"], config["SECRET_KEY"])

    def test_pages_cors_is_restricted_to_the_production_origin(self):
        production = self.load_settings()
        development = self.load_settings(DEBUG="True")
        pages = "https://admoujta.github.io"
        self.assertFalse(production["CORS_ALLOW_ALL_ORIGINS"])
        self.assertEqual(production["CORS_ALLOWED_ORIGINS"], [pages])
        self.assertEqual(development["CORS_ALLOWED_ORIGINS"], [
            "http://localhost:8081", "http://127.0.0.1:8081",
        ])
        with self.settings(CORS_ALLOWED_ORIGINS=production["CORS_ALLOWED_ORIGINS"]):
            for origin in (pages, "https://other.github.io", "http://localhost:8081"):
                response = self.client.options(
                    "/api/profile/reminders/", secure=True, HTTP_ORIGIN=origin,
                    HTTP_ACCESS_CONTROL_REQUEST_METHOD="PUT",
                    HTTP_ACCESS_CONTROL_REQUEST_HEADERS="authorization,content-type",
                )
                if origin == pages:
                    self.assertEqual(response["Access-Control-Allow-Origin"], pages)
                    self.assertIn("authorization", response["Access-Control-Allow-Headers"])
                    self.assertIn("PUT", response["Access-Control-Allow-Methods"])
                else:
                    self.assertNotIn("Access-Control-Allow-Origin", response)
            self.assertEqual(self.client.get(
                "/api/profile/reminders/", secure=True, HTTP_ORIGIN=pages,
            ).status_code, 401)

    def test_trusted_proxy_option_must_be_enabled_explicitly(self):
        config = self.load_settings(TRUST_PROXY_SSL_HEADER="True")
        self.assertEqual(
            config["SECURE_PROXY_SSL_HEADER"], ("HTTP_X_FORWARDED_PROTO", "https")
        )

    def test_missing_required_values_fail_at_startup(self):
        for name in (
            "DJANGO_SECRET_KEY", "DJANGO_JWT_SIGNING_KEY", "DATABASE_URL", "ALLOWED_HOSTS"
        ):
            with self.subTest(variable=name), self.assertRaisesRegex(
                ImproperlyConfigured, name
            ):
                self.load_settings((name,))

    def test_unsafe_values_fail_at_startup(self):
        shared_key = secrets.token_urlsafe(48)
        for message, overrides in (
            ("DJANGO_SECRET_KEY", {"DJANGO_SECRET_KEY": "weak"}),
            ("separate Django and JWT", {
                "DJANGO_JWT_SIGNING_KEY": shared_key, "DJANGO_SECRET_KEY": shared_key,
            }),
            ("ALLOWED_HOSTS", {"ALLOWED_HOSTS": "*"}),
            ("DATABASE_URL", {"DATABASE_URL": "sqlite:///db.sqlite3"}),
            ("DATABASE_URL", {"DATABASE_URL": "postgresql://fitlife@localhost:5433/"}),
        ):
            with self.subTest(case=message), self.assertRaisesRegex(
                ImproperlyConfigured, message
            ):
                self.load_settings(**overrides)

    def test_cron_credential_is_optional_but_must_be_strong_and_independent(self):
        self.assertEqual(self.load_settings()["CRON_SECRET"], "")
        with self.assertRaisesRegex(ImproperlyConfigured, "CRON_SECRET"):
            self.load_settings(CRON_SECRET="short")
        for name in ("DJANGO_SECRET_KEY", "DJANGO_JWT_SIGNING_KEY"):
            shared = secrets.token_urlsafe(64)
            with self.subTest(name=name), self.assertRaisesRegex(ImproperlyConfigured, "separate cron"):
                self.load_settings(CRON_SECRET=shared, **{name: shared})
        independent = secrets.token_urlsafe(64)
        config = self.load_settings(CRON_SECRET=independent)
        self.assertEqual(config["CRON_SECRET"], independent)
        self.assertFalse(config.get("SECRET_KEY_FALLBACKS"))

    def test_malformed_database_url_error_excludes_credentials(self):
        marker = "placeholder-password"
        with self.assertRaises(ImproperlyConfigured) as error:
            self.load_settings(DATABASE_URL=f"postgresql://role:{marker}@localhost:bogus/fitlife")

        self.assertIn("DATABASE_URL", str(error.exception))
        self.assertNotIn(marker, str(error.exception))

    def test_vercel_uses_exact_hosts_https_and_short_lived_connections(self):
        public = "fitlife-test.vercel.app"
        deployment = "fitlife-test-123.vercel.app"
        config = self.load_settings(
            ("ALLOWED_HOSTS",),
            VERCEL="1",
            VERCEL_PROJECT_PRODUCTION_URL=public,
            VERCEL_URL=deployment,
            DATABASE_URL="postgresql://role@ep-demo-pooler.eu-central-1.aws.neon.tech/fitlife",
        )
        self.assertEqual(config["ALLOWED_HOSTS"], [public, deployment])
        self.assertEqual(config["SECURE_PROXY_SSL_HEADER"], ("HTTP_X_FORWARDED_PROTO", "https"))
        self.assertEqual(config["CORS_ALLOWED_ORIGINS"], ["https://admoujta.github.io"])
        db = config["DATABASES"]["default"]
        self.assertEqual(db["CONN_MAX_AGE"], 0)
        self.assertTrue(db["DISABLE_SERVER_SIDE_CURSORS"])
        self.assertEqual(db["OPTIONS"]["sslmode"], "verify-full")

    def test_vercel_rejects_debug_local_and_unpooled_connections(self):
        with self.assertRaisesRegex(ImproperlyConfigured, "DEBUG"):
            self.load_settings(VERCEL="1", DEBUG="True")
        with self.assertRaisesRegex(ImproperlyConfigured, "Neon"):
            self.load_settings(VERCEL="1")
        with self.assertRaisesRegex(ImproperlyConfigured, "pooled"):
            self.load_settings(
                VERCEL="1",
                DATABASE_URL="postgresql://role@ep-demo.eu-central-1.aws.neon.tech/fitlife",
            )
