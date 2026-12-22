from django.contrib.auth import get_user_model
from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework.exceptions import APIException, ValidationError
from rest_framework.parsers import JSONParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.authentication import JWTAuthentication

from . import coach, demo, providers, quota, vision
from .models import Conversation, MealAnalysis, Message
from .serializers import (
    AnalysisSerializer, Confirmation, ConversationInput, ConversationSerializer, MessageInput,
    MessageSerializer, PhotoInput,
)


class Conflict(APIException):
    status_code = 409
    default_detail = {"code": "conversation_changed"}


class PrivateView(APIView):
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated]
    parser_classes = [JSONParser]

    def validated(self, serializer):
        body = serializer(data=self.request.data)
        body.is_valid(raise_exception=True)
        return body.validated_data

    def history_page(self, queryset, size):
        before = self.request.query_params.get("before")
        if before is not None:
            if not before.isascii() or not before.isdigit() or len(before) > 19 or int(before) >= 2**63:
                raise ValidationError({"code": "invalid_cursor"})
            queryset = queryset.filter(pk__lt=before)
        return queryset.order_by("-pk")[:size]


class Status(PrivateView):
    def get(self, request):
        try:
            provider = providers.get_provider()
        except providers.Unavailable:
            return Response({"configured": False, "provider": None, "remaining": 0})
        status = {"configured": True, "provider": provider.name, "demo": provider.demo,
                  "remaining": quota.remaining(request.user)}
        if provider.demo:
            status["prompts"] = demo.PROMPTS
        return Response(status)


class SamplePhoto(PrivateView):
    def get(self, request):
        if not providers.get_provider().demo:
            raise providers.Unavailable()
        return Response({"image": demo.photo()})


class Conversations(PrivateView):
    def get(self, request):
        threads = Conversation.objects.filter(user=request.user)
        return Response(ConversationSerializer(threads, many=True).data)

    @transaction.atomic
    def post(self, request):
        values = self.validated(ConversationInput)
        get_user_model().objects.select_for_update().get(pk=request.user.pk)
        if Conversation.objects.filter(user=request.user).count() >= 100:
            return Response({"code": "conversation_limit"}, status=409)
        thread = Conversation.objects.create(user=request.user, **values)
        return Response(ConversationSerializer(thread).data, status=201)


class ConversationDetail(PrivateView):
    @transaction.atomic
    def delete(self, request, pk):
        get_object_or_404(Conversation.objects.select_for_update(), user=request.user, pk=pk).delete()
        return Response(status=204)


class Messages(PrivateView):
    def get(self, request, pk):
        thread = get_object_or_404(Conversation, user=request.user, pk=pk)
        recent = list(self.history_page(thread.messages, 100))
        return Response(MessageSerializer(recent[::-1], many=True).data)

    def post(self, request, pk):
        thread = get_object_or_404(Conversation, user=request.user, pk=pk)
        provider = providers.get_provider()
        if provider.demo:
            example = self.validated(demo.Question)
            lang = example["language"]
            values = {"content": demo.PROMPTS[example["prompt"]][lang], "language": lang, "share_context": False}
        else:
            values = self.validated(MessageInput)
            values.pop("consent")
        quota.reserve(request.user)
        answer = coach.reply(provider, thread, **values)
        # Never hold database locks while waiting for an external API.
        with transaction.atomic():
            current = get_object_or_404(Conversation.objects.select_for_update(), user=request.user, pk=pk)
            if current.updated_at != thread.updated_at:
                raise Conflict()
            for role, content in (("user", values["content"]), ("assistant", answer)):
                Message.objects.create(conversation=current, role=role, content=content,
                                       shared_context=values["share_context"])
            current.save(update_fields=["updated_at"])
            recent = list(current.messages.order_by("-pk")[:100])
            return Response(MessageSerializer(recent[::-1], many=True).data, status=201)


class Vision(PrivateView):
    def get(self, request):
        analyses = self.history_page(MealAnalysis.objects.filter(user=request.user), 50)
        return Response(AnalysisSerializer(analyses, many=True).data)

    def post(self, request):
        provider = providers.get_provider()
        values = self.validated(demo.Sample if provider.demo else PhotoInput)
        quota.reserve(request.user)
        image = demo.photo() if provider.demo else vision.sanitize_photo(values["image"])
        items = vision.detect(provider, image, values["language"])
        analysis = MealAnalysis.objects.create(user=request.user, items=items)
        return Response(AnalysisSerializer(analysis).data, status=201)


class VisionDetail(PrivateView):
    @transaction.atomic
    def delete(self, request, pk):
        get_object_or_404(MealAnalysis.objects.select_for_update(), user=request.user, pk=pk).delete()
        return Response(status=204)


class ConfirmAnalysis(PrivateView):
    def post(self, request, pk):
        values = self.validated(Confirmation)
        analysis = vision.confirm(request.user, pk, values["meal_type"], values["items"])
        return Response(AnalysisSerializer(analysis).data, status=201)
