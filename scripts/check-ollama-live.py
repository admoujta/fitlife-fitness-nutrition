"""Opt-in live check on a disposable localhost DB. Supply three approved public food JPEGs."""
import base64
import os
from pathlib import Path
import secrets
import sys
from time import monotonic
from urllib.parse import urlsplit


def run():
    if len(sys.argv) != 4 or urlsplit(os.getenv("DATABASE_URL", "")).hostname != "127.0.0.1":
        sys.exit("Requires a local database and three public meal JPEGs")
    sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))
    os.environ.update(DJANGO_SETTINGS_MODULE="config.settings", FITLIFE_AI_PROVIDER="ollama",
                      FITLIFE_AI_KEY="", FITLIFE_GEMINI_PAID_KEY="", DEBUG="False",
                      ALLOWED_HOSTS="testserver", DJANGO_SECRET_KEY=secrets.token_urlsafe(64),
                      DJANGO_JWT_SIGNING_KEY=secrets.token_urlsafe(64))
    import django
    django.setup()
    from django.contrib.auth import get_user_model
    from django.core.management import call_command
    from django.db import connection
    from rest_framework.test import APIClient
    from rest_framework_simplejwt.tokens import RefreshToken
    from intelligence.providers import Ollama, get_provider
    from nutrition.models import MealEntry

    if connection.settings_dict["HOST"] != "127.0.0.1" or not isinstance(get_provider(), Ollama):
        sys.exit("Local inference unavailable")
    original = connection.settings_dict["NAME"]
    temporary = "test_local_" + secrets.token_hex(8)
    connection.settings_dict["TEST"]["NAME"] = temporary
    connection.creation.create_test_db(verbosity=0, serialize=False)
    try:
        if connection.settings_dict["NAME"] != temporary:
            sys.exit("Unexpected database")
        call_command("seed_exercises", verbosity=0)
        client = APIClient()
        passed = True
        for index, (language, content) in enumerate([
            ("fr", "Propose un programme de deux séances sans matériel pour débuter."),
            ("en", "How can I build a regular exercise habit when working from home?"),
            ("ar", "كيف أستعيد نشاطي بعد التمرين؟"),
        ]):
            user = get_user_model().objects.create_user("example-" + language)
            client.credentials(HTTP_AUTHORIZATION="Bearer " + str(RefreshToken.for_user(user).access_token))
            def post(path, values):
                start = monotonic()
                result = client.post("/api/ai/" + path, values, format="json", secure=True)
                print(language, path, result.status_code, round(monotonic() - start, 1), "s", flush=True)
                return result

            thread = post("conversations/", {"title": "Example"}).json()
            common = {"language": language, "consent": True, "local_inference": True}
            question = dict(common, content=content)
            if not index:
                question["plan"] = {"days": 2, "equipment": "bodyweight"}
            answer = post(f'conversations/{thread["id"]}/messages/', question)
            if answer.status_code == 201:
                reply = answer.json()[-1]
                print(reply["content"], flush=True)
                passed &= reply["recipient"] == "ollama" and (index != 0 or len(reply["sessions"]) == 2)
            else:
                passed = False
            photo = Path(sys.argv[index + 1]).read_bytes()
            analysis = post("vision/", dict(common, image=base64.b64encode(photo).decode()))
            if analysis.status_code == 201:
                print([item["name"] for item in analysis.json()["items"]], flush=True)
            else:
                passed = False
        return passed and not MealEntry.objects.exists()
    finally:
        if connection.settings_dict["NAME"] == temporary:
            connection.creation.destroy_test_db(original, verbosity=0)


if __name__ == "__main__":
    sys.exit(0 if run() else 1)
