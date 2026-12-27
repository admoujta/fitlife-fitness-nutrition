from contextlib import contextmanager
from datetime import timedelta

from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import APIException

from .models import InferenceRequest


class InProgress(APIException):
    status_code = 409
    default_detail = {"code": "request_in_progress"}


@contextmanager
def claim(user, request_id, thread=None):
    """Reserve before quota. Never keep a DB transaction open during generation."""
    if request_id is None:
        yield None
        return
    with transaction.atomic():
        requests = InferenceRequest.objects.filter(user=user)
        # A terminated worker may have left an unfinished reservation.
        requests.filter(completed=False, started_at__lt=timezone.now() - timedelta(minutes=10)).delete()
        receipt, created = InferenceRequest.objects.select_for_update().get_or_create(
            user=user, request_id=request_id, defaults={"thread": thread},
        )
        if not created and (not receipt.completed or receipt.thread_id != getattr(thread, "pk", None)):
            raise InProgress()
    try:
        yield receipt
    finally:
        if created:
            InferenceRequest.objects.filter(pk=receipt.pk, completed=False).delete()


def complete(receipt, analysis=None):
    # Atomic with saving the messages or the analysis. A stale worker must roll back.
    if receipt and not InferenceRequest.objects.filter(pk=receipt.pk, completed=False).update(
        completed=True, analysis=analysis,
    ):
        raise InProgress()
