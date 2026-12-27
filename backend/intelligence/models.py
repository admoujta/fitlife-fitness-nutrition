from django.conf import settings
from django.db import models


class Conversation(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    request_id = models.UUIDField(null=True)
    title = models.CharField(max_length=80)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-updated_at", "-id"]
        constraints = [
            models.UniqueConstraint(fields=["user", "request_id"], name="one_thread_per_request"),
        ]
        indexes = [models.Index(fields=["user", "-updated_at", "-id"])]


class Message(models.Model):
    conversation = models.ForeignKey(Conversation, on_delete=models.CASCADE, related_name="messages")
    role = models.CharField(max_length=9, choices=[("user", "user"), ("assistant", "assistant")])
    content = models.TextField()
    shared_context = models.BooleanField(default=False)
    recipient = models.CharField(max_length=16, default="", blank=True)
    # Only server-rendered sessions can be copied to a program.
    sessions = models.JSONField(default=list)
    suggestions = models.JSONField(default=list)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["id"]
        indexes = [models.Index(fields=["conversation", "id"])]


class Program(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    message = models.OneToOneField(Message, null=True, on_delete=models.SET_NULL)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-id"]


class PlannedSession(models.Model):
    program = models.ForeignKey(Program, related_name="sessions", on_delete=models.CASCADE)
    date = models.DateField()
    instructions = models.TextField()
    workout = models.OneToOneField("workouts.WorkoutSession", null=True, on_delete=models.SET_NULL)

    class Meta:
        ordering = ["date", "id"]
        constraints = [
            models.UniqueConstraint(fields=["program", "date"], name="one_program_session_per_day"),
        ]


class MealAnalysis(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    # Never persist images, user prompts, image URLs or raw provider responses here.
    items = models.JSONField()
    created_at = models.DateTimeField(auto_now_add=True)
    confirmed_at = models.DateTimeField(null=True)

    class Meta:
        ordering = ["-id"]
        indexes = [models.Index(fields=["user", "-id"])]


class RequestBudget(models.Model):
    # One bounded, rolling window per account and one shared by all Vercel instances.
    scope = models.CharField(primary_key=True, max_length=32)
    user = models.OneToOneField(settings.AUTH_USER_MODEL, null=True, on_delete=models.CASCADE)
    attempts = models.JSONField(default=list)


class InferenceRequest(models.Model):
    """A retry receipt. No copy of the prompt, response, image or token."""
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    request_id = models.UUIDField()
    thread = models.ForeignKey(Conversation, null=True, on_delete=models.CASCADE)
    analysis = models.OneToOneField(MealAnalysis, null=True, on_delete=models.CASCADE)
    started_at = models.DateTimeField(auto_now_add=True)
    completed = models.BooleanField(default=False)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["user", "request_id"], name="one_inference_per_request"),
        ]


class AgentState(models.Model):
    """Singleton row serializes admission, leases and quota reservations."""
    seen = models.DateTimeField(null=True)
    session = models.UUIDField(null=True)
    nonces = models.JSONField(default=dict)


class PrivateJob(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    request_id = models.UUIDField()
    thread = models.ForeignKey(Conversation, null=True, on_delete=models.CASCADE)
    version = models.DateTimeField(null=True)
    analysis = models.OneToOneField(MealAnalysis, null=True, on_delete=models.CASCADE)
    fingerprint = models.CharField(max_length=64)
    payload = models.BinaryField(default=bytes)
    context = models.BinaryField(default=bytes)
    created = models.DateTimeField(auto_now_add=True)
    expires = models.DateTimeField(db_index=True)
    lease = models.UUIDField(null=True)
    state = models.CharField(max_length=10, default="queued", db_index=True)
    error = models.PositiveSmallIntegerField(null=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["user", "request_id"], name="unique_private_job"),
        ]
