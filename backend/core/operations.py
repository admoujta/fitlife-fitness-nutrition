"""Operational endpoints, independent of member authentication."""
import logging
from secrets import compare_digest

from django.conf import settings
from django.core.management import call_command
from django.db import DatabaseError, InterfaceError, OperationalError, connection
from django.http import JsonResponse
from django.views.decorators.http import require_GET
from drf_spectacular.utils import extend_schema
from .schema import record
from rest_framework.decorators import api_view, authentication_classes, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response


@extend_schema(responses={200: record(status="string"), 503: record(code="string")})
@api_view(["GET"])
@authentication_classes([])
@permission_classes([AllowAny])
def ready(request):
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
            if cursor.fetchone() == (1,):
                return Response({"status": "ready"})
    except (DatabaseError, InterfaceError):
        pass
    return Response({"code": "database_unavailable"}, status=503, headers={"Retry-After": "10"})


@require_GET
def maintenance(request):
    key = settings.CRON_SECRET
    if not key or not compare_digest(request.headers.get("Authorization", "").encode(), f"Bearer {key}".encode()):
        return JsonResponse({"code": "not_found"}, status=404)
    call_command("purge_security")
    return JsonResponse({"status": "ok"})


class ApiErrors:
    """Keep DRF field errors intact. Never serve a Django HTML error page to a mobile client."""
    def __init__(self, get_response):
        self.get_response = get_response

    def process_exception(self, request, exception):
        if request.path_info.startswith("/api/") and isinstance(exception, (OperationalError, InterfaceError)):
            return JsonResponse({"code": "database_unavailable"}, status=503, headers={"Retry-After": "10"})
        return None

    def __call__(self, request):
        response = self.get_response(request)
        if not request.path_info.startswith("/api/"):
            return response
        status = response.status_code
        if status >= 500:
            route = getattr(request.resolver_match, "route", "unresolved")
            logging.getLogger("fitlife").error("api_error status=%d route=%s", status, route)
        if status >= 400 and (not response.get("Content-Type", "").startswith("application/json")
                              or not response.content):
            codes = {400: "bad_request", 403: "forbidden", 404: "not_found", 405: "method_not_allowed",
                     413: "invalid_size", 503: "unavailable"}
            original = response
            response = JsonResponse({"code": codes.get(status, "server_error" if status >= 500 else "request_error")},
                                    status=status)
            for name in ("Allow", "Retry-After", "WWW-Authenticate"):
                if name in original:
                    response[name] = original[name]
        response["Cache-Control"] = "private, no-store"
        return response
