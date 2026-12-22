"""Only this adapter knows the provider wire format. No client-supplied model or URL."""
import http.client
import json
import os
import re
import ssl

import certifi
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
        client = http.client.HTTPSConnection(
            "api.openai.com", context=ssl.create_default_context(cafile=certifi.where()), timeout=20,
        )
        try:
            client.request("POST", "/v1/chat/completions", body=json.dumps(payload).encode(), headers={
                "Authorization": f"Bearer {self._key}", "Content-Type": "application/json",
            })
            response = client.getresponse()
            if response.status in (401, 403):
                raise Unavailable()
            if response.status == 429:
                raise Throttled(wait=60)
            if response.status != 200:
                raise InvalidResponse()
            raw = response.read(65537)
            if len(raw) > 65536:
                raise InvalidResponse()
            choice = json.loads(raw)["choices"][0]
            if choice["message"].get("refusal") or choice["finish_reason"] == "content_filter":
                raise Refused()
            if choice["finish_reason"] != "stop":
                raise InvalidResponse()
            answer = json.loads(choice["message"]["content"])
            if not isinstance(answer, dict):
                raise InvalidResponse()
            return answer
        except TimeoutError:
            raise ProviderTimeout() from None
        except (OSError, http.client.HTTPException, ValueError, TypeError, IndexError,
                AttributeError, KeyError, RecursionError):
            raise InvalidResponse() from None
        finally:
            client.close()


def get_provider():
    """A new adapter only needs a name and generate(**kwargs) returning a JSON object."""
    key = os.getenv("FITLIFE_AI_KEY", "").strip()
    if os.getenv("FITLIFE_AI_PROVIDER") == "openai" and re.fullmatch(r"sk-[A-Za-z0-9_-]{20,512}", key):
        return OpenAI(key)
    raise Unavailable()
