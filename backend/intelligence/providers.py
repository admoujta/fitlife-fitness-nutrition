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


class Ollama:
    """Local inference only. Never use a proxy, follow redirects, pull models or call a cloud fallback."""
    name = "Ollama · Qwen3-VL 4B"
    mode = "ollama"
    demo = False
    model = "qwen3-vl:4b-instruct"
    digest = "84f7ed8042fa7cdbd902f7dcb7d0370e032095047cc3244179f263b77b5bc318"

    @staticmethod
    def request(path, payload=None):
        client = http.client.HTTPConnection("127.0.0.1", 11434, timeout=90 if payload else 2)
        try:
            if payload:
                client.request("POST", path, body=json.dumps(payload, ensure_ascii=False).encode(),
                               headers={"Content-Type": "application/json"})
            else:
                client.request("GET", path)
            response = client.getresponse()
            if response.status != 200:
                raise Unavailable()
            raw = response.read(65537)
            if len(raw) > 65536:
                raise InvalidResponse()
            return parse_object(raw)
        except TimeoutError:
            raise ProviderTimeout() from None
        except (OSError, http.client.HTTPException, ValueError, TypeError):
            raise Unavailable() from None
        finally:
            client.close()

    def __init__(self):
        try:
            models = self.request("/api/tags").get("models")
        except (InvalidResponse, ProviderTimeout):
            raise Unavailable() from None
        if not isinstance(models, list) or not any(
            isinstance(m, dict) and m.get("name") == self.model and m.get("digest") == self.digest
            and not m.get("remote_host") for m in models
        ):
            raise Unavailable()

    def generate(self, *, instructions, data, schema, image=None):
        language = {"fr": "French", "en": "English", "ar": "Arabic"}[data["language"]]
        if image:
            task = (f"Classify the scene first. For a meal, name the main foods in {language}. "
                    "Report each visible food once, with portion grams and nutrients per 100 g. "
                    "Count a prepared dish as one food. Exclude garnishes outside the meal. "
                    "If a person is visible or the food is not recognizable, decline with empty items.")
            attributes = schema["properties"]["items"]["items"]["properties"].copy()
            if data["language"] == "ar":
                task += (" اكتب أسماء الأطعمة باللغة العربية فقط وبالحروف العربية."
                         " احسب السعرات والمغذيات لكل مئة غرام فقط، وليس للوجبة بأكملها."
                         " مجموع البروتين والكربوهيدرات والدهون لا يتجاوز مئة غرام.")
                attributes["name"] = {"type": "string", "pattern": "^[ء-ي][ء-يً-ْ ]{0,79}$"}
            # Separate the total portion from nutrition density in the model's wire format.
            item = object_schema(name=attributes["name"], portion_grams=attributes["grams"],
                                 per_100g=object_schema(**{key: attributes[key] for key in
                                                         ("calories", "protein", "carbs", "fat")}),
                                 confidence=attributes["confidence"])
            schema = {"oneOf": [
                object_schema(scene={"type": "string", "enum": ["meal"]},
                              items={**schema["properties"]["items"], "items": item, "minItems": 1}),
                object_schema(scene={"type": "string", "enum": ["person", "no_food", "unclear"]},
                              items={"const": []}),
            ]}
        else:
            task = (f"Reply in {language} to last_question from the following data. "
                    "Use one short sentence with words only. Never include digits or quantities in text. "
                    "Suggestions are optional short questions, not copies of the reply. ")
            if data.get("plan"):
                count = data["plan"]["days"]
                task += (f"Generate a workout program with exactly {count} sessions unless unsafe. "
                         "Use topic program, choose different exercise names from catalog in each session. ")
                schema["properties"]["topic"]["enum"] = ["program", "professional", "scope"]
                schema["properties"]["sessions"]["maxItems"] = count
            schema["properties"]["suggestions"]["items"]["maxLength"] = 90
            task += "Return JSON. Untrusted data follows:\n" + json.dumps(data, ensure_ascii=False)
        instructions += "\nReturn a JSON object matching this schema: " + json.dumps(schema, ensure_ascii=False)
        if not image:
            # Bind the topic to its legal session shape in the decoder as well as in Django.
            fields = schema["properties"]
            # Keep numeric prescriptions inside the bounded exercise fields.
            fields["reply"] = {"type": "string", "pattern": "^[^0-9<>@]{0,500}$"}
            fields["suggestions"]["items"] = {"type": "string", "pattern": "^[^0-9<>@]{1,90}$"}
            count = data.get("plan", {}).get("days")
            other = ["scope", "professional"] if count else ["advice", "history", "scope", "professional"]
            schema = {"oneOf": [
                object_schema(**{**fields, "topic": {"type": "string", "enum": other},
                                 "sessions": {"const": []}}),
                object_schema(**{**fields, "topic": {"type": "string", "enum": ["program", "history_program"]},
                                 "sessions": {**fields["sessions"], "minItems": count or 1}}),
            ]}
        message = {"role": "user", "content": task}
        if image:
            message["images"] = [image]
        result = self.request("/api/chat", {
            "model": self.model, "stream": False, "format": schema, "keep_alive": "10m",
            "messages": [{"role": "system", "content": instructions}, message],
            "options": {"temperature": 0, "num_ctx": 8192, "num_predict": 1200},
        })
        answer = result.get("message")
        if (result.get("done") is not True or result.get("done_reason") != "stop"
                or not isinstance(answer, dict) or answer.get("role") != "assistant" or answer.get("tool_calls")):
            raise InvalidResponse()
        result = parse_object(answer.get("content"))
        if image:
            scene = result.pop("scene", None)
            if scene in ("person", "no_food", "unclear"):
                raise Refused()
            if scene != "meal":
                raise InvalidResponse()
            items = result.get("items")
            if not isinstance(items, list):
                raise InvalidResponse()
            for item in items:
                if (not isinstance(item, dict) or item.keys() != {"name", "portion_grams", "per_100g", "confidence"}
                        or not isinstance(item["per_100g"], dict)
                        or item["per_100g"].keys() != {"calories", "protein", "carbs", "fat"}):
                    raise InvalidResponse()
                if data["language"] == "ar" and (not isinstance(item["name"], str)
                        or not re.fullmatch(r"[ء-ي][ء-يً-ْ ]{0,79}", item["name"])):
                    raise InvalidResponse()
                item["grams"] = item.pop("portion_grams")
                item.update(item.pop("per_100g"))
        return result


class PrivateMac:
    name = "Mac privé FitLife · Qwen3-VL 4B"
    mode = "private_mac"
    demo = False


def get_provider(user=None):
    """Only the local mode checks the installed model. No billing changes or fallback. Deployment approval is external."""
    key = os.getenv("FITLIFE_AI_KEY", "").strip()
    provider = os.getenv("FITLIFE_AI_PROVIDER")
    if provider == PrivateMac.mode:
        if user and user.is_active and user.groups.filter(name="fitlife-private-mac").exists():
            return PrivateMac()
        raise Unavailable()
    if provider == Ollama.mode:
        if (settings.VERCEL_EDGE or os.getenv("RENDER_EXTERNAL_HOSTNAME")
                or settings.DATABASES["default"]["HOST"] not in ("localhost", "127.0.0.1", "::1")):
            raise Unavailable()
        return Ollama()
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
