from drf_spectacular.utils import extend_schema
from .schema import record
from rest_framework.decorators import (
    api_view,
    authentication_classes,
    permission_classes,
)
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response


@extend_schema(responses={200: record(status="string", application="string", service="string", message="string")})
@api_view(["GET"])
@authentication_classes([])
@permission_classes([AllowAny])
def health(request):
    return Response({
        "status": "success",
        "application": "FitLife",
        "service": "Backend API",
        "message": "FitLife API is running"
    })


@extend_schema(responses={200: record(id="integer", username="string", email="string")})
@api_view(["GET"])
@permission_classes([IsAuthenticated])
def current_user(request):
    user = request.user

    return Response({
        "id": user.id,
        "username": user.get_username(),
        "email": user.email,
    })
