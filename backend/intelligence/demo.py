"""Only server-owned examples are eligible for the unpaid Gemini service."""
import base64
from functools import lru_cache
from pathlib import Path

from rest_framework import serializers

from .serializers import AIRequest, Consent
from .vision import sanitize_photo

PROMPTS = {
    "plan": {
        "fr": "Propose deux séances sans matériel pour un adulte débutant fictif.",
        "en": "Plan two bodyweight workouts for a fictional adult beginner.",
        "ar": "اقترح حصتين دون معدات لشخص بالغ افتراضي مبتدئ.",
    },
    "short": {
        "fr": "Adapte ce programme à une seule séance courte.",
        "en": "Adapt that plan to one short session.",
        "ar": "عدّل هذا البرنامج ليصبح حصة قصيرة واحدة.",
    },
    "weights": {
        "fr": "Propose une variante avec haltères.",
        "en": "Suggest a variation with dumbbells.",
        "ar": "اقترح نسخة باستخدام الدمبل.",
    },
    "recovery": {
        "fr": "Comment récupérer après le sport ?",
        "en": "How can someone recover after exercise?",
        "ar": "كيف يمكن التعافي بعد الرياضة؟",
    },
    "habits": {
        "fr": "Comment garder une habitude régulière ?",
        "en": "How can someone maintain a regular routine?",
        "ar": "كيف يمكن الحفاظ على روتين منتظم؟",
    },
}
APPROVED = {text: text for translations in PROMPTS.values() for text in translations.values()}


class DemoRequest(AIRequest):
    google_demo = Consent()


class Question(DemoRequest):
    prompt = serializers.ChoiceField(choices=tuple(PROMPTS))


class Sample(DemoRequest):
    sample = serializers.ChoiceField(choices=["apple"])


def history(messages):
    # Reconstruct only canonical questions, never assistant text, titles, IDs or raw DB strings.
    return [{"role": "user", "content": APPROVED[msg.content]} for msg in reversed(messages)
            if msg.role == "user" and not msg.shared_context and msg.content in APPROVED]


@lru_cache(maxsize=1)
def photo():
    # Red Apple by Abhijit Tembhekar, CC BY 2.0. Source and changes in docs/ai.md.
    raw = Path(__file__).with_name("red-apple.jpg").read_bytes()
    return sanitize_photo(base64.b64encode(raw).decode("ascii"))
