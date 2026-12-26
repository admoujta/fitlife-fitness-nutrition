"""Provider-specific wire formats. No client-supplied model or URL."""
import http.client
import json
import os
import re
import ssl

import certifi
from django.conf import settings
from rest_framework.exceptions import APIException, Throttled


class Unavailable(APIException):
    status_code = 503
    default_detail = {"code": "ai_unavailable"}


class InvalidResponse(APIException):
    status_code = 502
    default_detail = {"code": "ai_invalid_response"}


class ProviderTimeout(APIException):
    status_code = 504
    default_detail = {"code": "ai_timeout"}


class Refused(APIException):
    status_code = 422
    default_detail = {"code": "ai_no_result"}


def object_schema(**properties):
    return {"type": "object", "properties": properties, "required": list(properties),
            "additionalProperties": False}


class OpenAI:
    name = "OpenAI"
    mode = "openai"
    demo = False

    def __init__(self, key):
        self._key = key

    def generate(self, *, instructions, data, schema, image=None):
        content = [{"type": "text", "text": json.dumps(data, ensure_ascii=False)}]
        if image:
            content.append({"type": "image_url", "image_url": {
                "url": "data:image/jpeg;base64," + image, "detail": "high",
            }})
        payload = {
            "model": "gpt-5.4-mini",
            "store": False,
            "messages": [
                {"role": "developer", "content": instructions},
                {"role": "user", "content": content},
            ],
            "response_format": {"type": "json_schema", "json_schema": {
                "name": "fitlife", "strict": True, "schema": schema,
            }},
            "max_completion_tokens": 1200,
        }
        result = request_json("api.openai.com", "/v1/chat/completions", payload,
                              {"Authorization": f"Bearer {self._key}"})
        try:
            choice = result["choices"][0]
            if choice["message"].get("refusal") or choice["finish_reason"] == "content_filter":
                raise Refused()
            if choice["finish_reason"] != "stop":
                raise InvalidResponse()
            return parse_object(choice["message"]["content"])
        except (TypeError, IndexError, AttributeError, KeyError):
            raise InvalidResponse() from None


def parse_object(raw):
    try:
        answer = json.loads(raw)
    except (ValueError, TypeError, RecursionError):
        raise InvalidResponse() from None
    if not isinstance(answer, dict):
        raise InvalidResponse()
    return answer


def request_json(host, path, payload, headers):
    client = http.client.HTTPSConnection(
        host, context=ssl.create_default_context(cafile=certifi.where()), timeout=20,
    )
    try:
        client.request("POST", path, body=json.dumps(payload).encode(),
                       headers={**headers, "Content-Type": "application/json"})
        response = client.getresponse()
        if response.status in (401, 403, 404) or (response.status == 400 and host == Gemini.host):
            raise Unavailable()
        if response.status == 429:
            delay = response.getheader("Retry-After")
            wait = int(delay) if isinstance(delay, str) and re.fullmatch(r"[0-9]{1,5}", delay) else 60
            raise Throttled(wait=max(1, min(wait, 86400)))
        if response.status in (408, 504):
            raise ProviderTimeout()
        if response.status == 503:
            raise Unavailable()
        if response.status != 200:
            raise InvalidResponse()
        raw = response.read(65537)
        if len(raw) > 65536:
            raise InvalidResponse()
        return parse_object(raw)
    except TimeoutError:
        raise ProviderTimeout() from None
    except (OSError, http.client.HTTPException, ValueError, TypeError):
        raise InvalidResponse() from None
    finally:
        client.close()


class Gemini:
    name = "Google Gemini"
    mode = "gemini"
    demo = True
    host = "generativelanguage.googleapis.com"
    model = "gemini-3.1-flash-lite"

    def __init__(self, key):
        self._key = key

    def generate(self, *, instructions, data, schema, image=None):
        parts = [{"text": json.dumps(data, ensure_ascii=False)}]
        if image:
            parts.append({"inlineData": {"mimeType": "image/jpeg", "data": image}})
        payload = {
            "systemInstruction": {"parts": [{"text": instructions}]},
            "contents": [{"role": "user", "parts": parts}],
            "generationConfig": {
                "responseMimeType": "application/json", "responseJsonSchema": schema,
                "maxOutputTokens": 1200, "candidateCount": 1,
            },
        }
        result = request_json(self.host, f"/v1beta/models/{self.model}:generateContent",
                              payload, {"x-goog-api-key": self._key})
        try:
            if result.get("promptFeedback", {}).get("blockReason"):
                raise Refused()
            candidate = result["candidates"][0]
            reason = candidate["finishReason"]
            if reason in ("SAFETY", "RECITATION", "BLOCKLIST", "PROHIBITED_CONTENT", "SPII", "IMAGE_SAFETY"):
                raise Refused()
            if reason != "STOP":
                raise InvalidResponse()
            chunks = candidate["content"]["parts"]
            return parse_object("".join(part["text"] for part in chunks if not part.get("thought")))
        except (TypeError, IndexError, AttributeError, KeyError):
            raise InvalidResponse() from None


class PaidGemini(Gemini):
    """A separate key and an adult-only account grant are required in addition to consent."""
    mode = "gemini_paid"
    demo = False


def get_provider(user=None):
    """No model discovery, billing changes or fallback. Deployment approval is external."""
    key = os.getenv("FITLIFE_AI_KEY", "").strip()
    provider = os.getenv("FITLIFE_AI_PROVIDER")
    if provider == PaidGemini.mode:
        paid_key = os.getenv("FITLIFE_GEMINI_PAID_KEY", "").strip()
        if (os.getenv("FITLIFE_GEMINI_PAID_APPROVED") == "yes"
                and paid_key != key and not paid_key.startswith("sk-")
                and re.fullmatch(r"[A-Za-z0-9_.-]{20,512}", paid_key)
                and user and user.is_active and user.groups.filter(name="fitlife-gemini-adults").exists()):
            return PaidGemini(paid_key)
        raise Unavailable()
    if (provider == "gemini" and settings.DEBUG and not key.startswith("sk-")
            and re.fullmatch(r"[A-Za-z0-9_.-]{20,512}", key)):
        return Gemini(key)
    if provider == "openai" and re.fullmatch(r"sk-[A-Za-z0-9_-]{20,512}", key):
        return OpenAI(key)
    raise Unavailable()
