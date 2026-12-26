"""Opt-in integration check. See docs/ai.md before running. No models or inputs from the CLI."""
import os
import secrets
import sys
from pathlib import Path
from time import sleep
from urllib.parse import urlsplit


def validate():
    if sys.argv[1:] != ["--free-tier-confirmed"] or urlsplit(os.environ["DATABASE_URL"]).hostname != "127.0.0.1":
        return False
    sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))
    os.environ.update(DJANGO_SETTINGS_MODULE="config.settings", FITLIFE_AI_PROVIDER="gemini",
                      DEBUG="True", ALLOWED_HOSTS="testserver", DJANGO_SECRET_KEY=secrets.token_urlsafe(64),
                      DJANGO_JWT_SIGNING_KEY=secrets.token_urlsafe(64))
    os.environ.pop("FITLIFE_AI_KEY", None)  # Django reads only the ignored local backend/.env key.
    import django
    django.setup()
    from django.contrib.auth import get_user_model
    from django.core.management import call_command
    from django.db import connection
    from rest_framework.test import APIClient
    from rest_framework_simplejwt.tokens import RefreshToken
    from intelligence.providers import Gemini, get_provider
    from nutrition.models import MealEntry

    if connection.settings_dict["HOST"] != "127.0.0.1" or not isinstance(get_provider(), Gemini):
        return False
    original = connection.settings_dict["NAME"]
    temporary = "test_gemini_" + secrets.token_hex(8)
    connection.settings_dict["TEST"]["NAME"] = temporary
    connection.creation.create_test_db(verbosity=0, serialize=False)
    try:
        if connection.settings_dict["NAME"] != temporary:
            return False
        call_command("seed_exercises", verbosity=0)
        user = get_user_model().objects.create_user("fictional-demo")
        client = APIClient()
        client.credentials(HTTP_AUTHORIZATION="Bearer " + str(RefreshToken.for_user(user).access_token))
        thread = client.post("/api/ai/conversations/", {"title": "Example"}, format="json").json()
        path = "/api/ai/conversations/" + str(thread["id"]) + "/messages/"
        requests = [
            ("Coach FR", path, {"language": "fr", "prompt": "plan"}),
            ("Coach EN", path, {"language": "en", "prompt": "short"}),
            ("Vision AR", "/api/ai/vision/", {"language": "ar", "sample": "apple"}),
        ]
        passed = True
        for index, (label, url, values) in enumerate(requests):
            if index:
                sleep(15)
            response = client.post(url, {**values, "consent": True, "google_demo": True}, format="json")
            print(label, response.status_code, flush=True)
            if response.status_code != 201:
                if response.status_code in (429, 503, 504):
                    return False
                passed = False
                continue
            data = response.json()
            if url == path:
                text = data[-1]["content"]
                count = text.count("Séance " if not index else "Session ")
                print("Validated sessions", count, flush=True)
                passed &= count == 2 - index
            else:
                found = any("تفاح" in item["name"] for item in data["items"])
                print("Apple recognized in Arabic", found, flush=True)
                passed &= found
        return passed and not MealEntry.objects.exists()
    finally:
        if connection.settings_dict["NAME"] == temporary:
            connection.creation.destroy_test_db(original, verbosity=0)


if __name__ == "__main__":
    try:
        ok = validate()
    except Exception as exc:
        print("Check failed", type(exc).__name__)
        ok = False
    sys.exit(0 if ok else 1)
