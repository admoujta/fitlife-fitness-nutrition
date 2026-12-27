from drf_spectacular.utils import extend_schema_view, extend_schema
from .schema import record
from datetime import datetime, timezone

from django.conf import settings
from django.contrib.auth import get_user_model
from django.db import OperationalError, InterfaceError
from django.db.models import F
from django.http import JsonResponse
from django.utils import timezone as clock
from django.utils.crypto import salted_hmac
from rest_framework import serializers
from rest_framework.exceptions import Throttled
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer, TokenRefreshSerializer
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from .models import RevokedRefresh, SecurityEvent


def reserve(scope, subject, maximum, seconds=600):
    # get_or_create + conditional UPDATE are safe across serverless instances.
    now = int(clock.now().timestamp())
    start = now - now % seconds
    key = salted_hmac(scope, subject, algorithm="sha256").hexdigest()
    event, _ = SecurityEvent.objects.get_or_create(
        scope=scope, subject=key, window=datetime.fromtimestamp(start, timezone.utc),
    )
    if not SecurityEvent.objects.filter(pk=event.pk, requests__lt=maximum).update(requests=F("requests")+1):
        refuse(event)
        raise Throttled(wait=start + seconds - now)
    return event


def refuse(event):
    SecurityEvent.objects.filter(pk=event.pk).update(refused=F("refused")+1)


def client_address(request):
    if settings.VERCEL_EDGE:
        return request.headers.get("x-vercel-forwarded-for", "unknown").split(",")[0].strip()
    return request.META.get("REMOTE_ADDR", "unknown")


class ApiProtection:
    public_limits = {
        "/api/auth/register/": ("registration", 10),
        "/api/auth/token/": ("login", 40),
        "/api/auth/token/refresh/": ("refresh", 80),
        "/api/auth/logout/": ("logout", 80),
        "/admin/login/": ("admin", 20),
    }

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        path = request.path_info
        if not path.startswith(("/api/", "/admin/")):
            return self.get_response(request)
        limit = self.public_limits.get(path)
        event = None
        max_size = {"/api/ai/vision/": 2100000, "/api/ai/agent/": 131072}.get(path, 65536)
        try:
            length = int(request.META.get("CONTENT_LENGTH") or 0)
        except ValueError:
            length = -1
        try:
            if length < 0 or length > max_size:
                response = JsonResponse({"code": "invalid_size"}, status=413)
            else:
                if limit and request.method == "POST":
                    event = reserve(limit[0], client_address(request), limit[1])
                response = self.get_response(request)
                if event and response.status_code >= 400:
                    refuse(event)
        except (OperationalError, InterfaceError):
            response = JsonResponse({"code": "database_unavailable"}, status=503)
            response["Retry-After"] = "10"
        except Throttled as exc:
            response = JsonResponse({"code": "rate_limited"}, status=429)
            response["Retry-After"] = str(exc.wait)
        response["Cache-Control"] = "private, no-store"
        return response


class Credentials(TokenObtainPairSerializer):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields["password"] = serializers.CharField(trim_whitespace=False, max_length=4096, write_only=True)
        self.fields["username"] = serializers.CharField(max_length=150, write_only=True)


@extend_schema_view(
    post=extend_schema(request=Credentials, responses={200: record(access="string", refresh="string")}),
)
class Login(TokenObtainPairView):
    serializer_class = Credentials

    def post(self, request, *args, **kwargs):
        name = request.data.get("username") if isinstance(request.data, dict) else None
        if name is not None and not isinstance(name, str):
            raise serializers.ValidationError({"username": "Invalid username."})
        if not name or not name.strip():
            return super().post(request, *args, **kwargs)
        event = reserve("login_account", name.strip().casefold(), 12)
        try:
            return super().post(request, *args, **kwargs)
        except Exception:
            refuse(event)
            raise


class RefreshSerializer(TokenRefreshSerializer):
    def validate(self, attrs):
        refresh = RefreshToken(attrs["refresh"])
        if RevokedRefresh.objects.filter(pk=refresh["jti"]).exists():
            raise InvalidToken()
        try:
            return super().validate(attrs)
        except get_user_model().DoesNotExist:
            raise InvalidToken() from None


@extend_schema_view(
    post=extend_schema(request={"application/json": record(refresh="string")}, responses={200: record(access="string")}),
)
class Refresh(TokenRefreshView):
    serializer_class = RefreshSerializer


@extend_schema_view(
    post=extend_schema(request={"application/json": record(refresh="string")}, responses={204: None}),
)
class Logout(APIView):
    # Possession of the refresh token authorizes revoking that token only.
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        raw = request.data.get("refresh") if isinstance(request.data, dict) else None
        if not isinstance(raw, str) or set(request.data) != {"refresh"}:
            raise serializers.ValidationError({"refresh": "Required."})
        try:
            token = RefreshToken(raw)
        except TokenError:
            raise InvalidToken() from None
        RevokedRefresh.objects.get_or_create(
            jti=token["jti"], defaults={"expires_at": datetime.fromtimestamp(token["exp"], timezone.utc)},
        )
        return Response(status=204)
