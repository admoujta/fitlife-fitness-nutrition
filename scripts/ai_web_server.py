"""Private process for check-ai.mjs. Real Django and disposable PostgreSQL, no external HTTP."""
import json
import os
from pathlib import Path
import secrets
import sys
from threading import Thread
from unittest.mock import Mock, patch
from urllib.parse import urlsplit
from wsgiref.simple_server import make_server

# Require an explicit, local QA server. Never fall back to the app's DATABASE_URL.
if urlsplit(os.environ["DATABASE_URL"]).hostname != "127.0.0.1":
    sys.exit(1)
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))
os.environ.update(
    DEBUG="true", ALLOWED_HOSTS="127.0.0.1", DJANGO_SECRET_KEY=secrets.token_urlsafe(64),
    DJANGO_JWT_SIGNING_KEY=secrets.token_urlsafe(64), FITLIFE_AI_PROVIDER="disabled", FITLIFE_AI_KEY="",
)

from config.wsgi import application
from django.core.management import call_command
from django.db import connection
from intelligence import providers

if connection.settings_dict["HOST"] != "127.0.0.1":
    sys.exit(1)


history = sys.argv[1:] == ["--history"]
local_live = sys.argv[1:] == ["--ollama-live"]
if local_live:
    os.environ.update(FITLIFE_AI_PROVIDER="ollama")

paid_mock = sys.argv[1:] == ["--mock-personal"]
gemini = sys.argv[1:] == ["--gemini"]
if gemini:
    os.environ.update(FITLIFE_AI_PROVIDER="gemini", FITLIFE_AI_KEY="x" * 40)


class FixtureTransport:
    """Static test fixtures for the provider's HTTP boundary, never imported by Django."""
    timeout = True

    def __init__(self, *args, **kwargs):
        self.answer = None

    def request(self, method, path, body, headers):
        if gemini or paid_mock:
            parts = json.loads(body)["contents"][0]["parts"]
            if len(parts) > 1:
                assert parts[1]["inlineData"]["mimeType"] == "image/jpeg"
                self.answer = {"items": [
                    dict(name="Pomme", grams=105, calories=53, protein=0.3, carbs=14, fat=0.2, confidence="low"),
                ]}
            else:
                assert not json.loads(parts[0]["text"])["training"]
                self.answer = dict(topic="program", tips=[], follow_up="none", sessions=[
                    [dict(name="Squat", sets=2, effort="easy")],
                ])
            if paid_mock and "topic" in self.answer:
                self.answer.update(reply="Voici une proposition adaptée.", suggestions=["Quelle récupération ?"])
            return
        content = json.loads(body)["messages"][1]["content"]
        if len(content) > 1:
            assert content[1]["image_url"]["url"].startswith("data:image/jpeg;base64,")
            self.answer = {"items": [
                dict(name="Pomme", grams=105, calories=53, protein=0.3, carbs=14, fat=0.2, confidence="low"),
                dict(name="Banane", grams=122, calories=91, protein=1, carbs=23, fat=0.3, confidence="medium"),
            ]}
        elif FixtureTransport.timeout:
            FixtureTransport.timeout = False
            raise TimeoutError()
        elif json.loads(content[0]["text"])["training"]:
            self.answer = dict(topic="program", tips=[], follow_up="none", sessions=[
                [dict(name="Squat", sets=2, effort="easy")],
            ])
        else:
            self.answer = dict(topic="advice", tips=["rest"], follow_up="none", sessions=[])

    def getresponse(self):
        result = Mock(status=200)
        if gemini or paid_mock:
            candidate = {"finishReason": "STOP", "content": {"parts": [{"text": json.dumps(self.answer)}]}}
            result.read.return_value = json.dumps({"candidates": [candidate]}).encode()
            return result
        choice = {"finish_reason": "stop", "message": {"content": json.dumps(self.answer)}}
        result.read.return_value = json.dumps({"choices": [choice]}).encode()
        return result

    def close(self):
        pass


def serve(environ, start_response):
    # The first status check exercises the genuinely disabled provider.
    response = application(environ, start_response)
    if history and environ["PATH_INFO"] == "/api/auth/register/" and response.status_code == 201:
        from intelligence.models import Conversation, Message
        thread = Conversation.objects.create(user_id=response.data["id"], title="QA History")
        strings = ["Texte de test. ", "Test content. ", "نص تجريبي. "]
        Message.objects.bulk_create([
            Message(conversation=thread, role="assistant" if i % 2 else "user",
                    content=f"QA{i} " + strings[i % 3] * (120 if i >= 101 else 3))
            for i in range(104)
        ])
    if paid_mock and environ["PATH_INFO"] == "/api/auth/register/" and response.status_code == 201:
        from django.contrib.auth import get_user_model
        from django.contrib.auth.models import Group
        user = get_user_model().objects.get(pk=response.data["id"])
        user.groups.add(Group.objects.get_or_create(name="fitlife-gemini-adults")[0])
        os.environ.update(FITLIFE_AI_PROVIDER="gemini_paid", FITLIFE_GEMINI_PAID_KEY="x"*40,
                          FITLIFE_GEMINI_PAID_APPROVED="yes")
    if not history and not local_live and not gemini and not paid_mock and environ["PATH_INFO"] == "/api/ai/status/":
        os.environ.update(FITLIFE_AI_PROVIDER="openai", FITLIFE_AI_KEY="sk-" + "x" * 40)
    return response


original = connection.settings_dict["NAME"]
disposable = "test_fitlife_ai_" + secrets.token_hex(8)
connection.settings_dict["TEST"]["NAME"] = disposable
connection.creation.create_test_db(verbosity=0, serialize=False)
try:
    assert connection.settings_dict["NAME"] == disposable
    call_command("seed_reference_foods", stdout=sys.stderr)
    call_command("seed_exercises", stdout=sys.stderr)
    with patch.object(providers.http.client, "HTTPSConnection", FixtureTransport):
        with make_server("127.0.0.1", 0, serve) as server:
            Thread(target=server.serve_forever, daemon=True).start()
            print(server.server_port, flush=True)
            sys.stdin.read()
            server.shutdown()
finally:
    if connection.settings_dict["NAME"] == disposable:
        connection.creation.destroy_test_db(original, verbosity=0)
