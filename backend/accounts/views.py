from django.contrib.auth import get_user_model
from django.db import transaction
from django.utils import translation
from drf_spectacular.utils import extend_schema
from core.schema import record
from rest_framework import status
from rest_framework.decorators import api_view, authentication_classes, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.authentication import JWTAuthentication

from .models import UserProfile
from .serializers import ProfileSerializer, RegisterSerializer


@extend_schema(request=RegisterSerializer, responses={201: record(id="integer", username="string", email="string", first_name="string", last_name="string")})
@api_view(["POST"])
@authentication_classes([])
@permission_classes([AllowAny])
@translation.override("fr")
def register(request):
    serializer = RegisterSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    user = serializer.save()
    return Response({
        "id": user.id,
        "username": user.username,
        "email": user.email,
        "first_name": user.first_name,
        "last_name": user.last_name,
    }, status=status.HTTP_201_CREATED)


@extend_schema(request=ProfileSerializer, responses=ProfileSerializer)
@api_view(["GET", "PATCH"])
@authentication_classes([JWTAuthentication])
@permission_classes([IsAuthenticated])
@translation.override("fr")
def profile(request):
    if request.method == "GET":
        instance = UserProfile.objects.filter(user=request.user).first() or UserProfile(user=request.user)
        return Response(ProfileSerializer(instance).data)

    with transaction.atomic():
        # Serialize concurrent edits, including first edit on a pre-V2 account.
        owner = get_user_model().objects.select_for_update().get(pk=request.user.pk)
        instance, _ = UserProfile.objects.get_or_create(user=owner)
        serializer = ProfileSerializer(instance, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)
