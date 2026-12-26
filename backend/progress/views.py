from drf_spectacular.utils import extend_schema_view, extend_schema
from core.schema import record
from django.db import transaction
from rest_framework import status
from rest_framework.exceptions import NotFound
from rest_framework.parsers import JSONParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.authentication import JWTAuthentication

from .models import Goal
from .serializers import GoalSerializer


def goal_response(goal, status_code=status.HTTP_200_OK):
    return Response(
        {"goal": GoalSerializer(goal).data if goal is not None else None},
        status=status_code,
    )


@extend_schema_view(
    get=extend_schema(responses={200: record(goal="object")}),
    put=extend_schema(request=GoalSerializer, responses={200: record(goal="object"), 201: record(goal="object")}),
    patch=extend_schema(request=GoalSerializer, responses={200: record(goal="object")}),
)
class GoalsView(APIView):
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated]
    parser_classes = [JSONParser]

    def get(self, request):
        return goal_response(Goal.objects.filter(user=request.user).first())

    def put(self, request):
        serializer = GoalSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        goal, created = Goal.objects.update_or_create(
            user=request.user, defaults=serializer.validated_data,
        )
        code = status.HTTP_201_CREATED if created else status.HTTP_200_OK
        return goal_response(goal, code)

    @transaction.atomic
    def patch(self, request):
        goal = Goal.objects.select_for_update().filter(user=request.user).first()
        if goal is None:
            raise NotFound("Create goals with PUT before using PATCH.")
        serializer = GoalSerializer(goal, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        return goal_response(serializer.save())
