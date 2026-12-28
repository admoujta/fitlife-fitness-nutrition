from datetime import timedelta

from django.core.management.base import BaseCommand
from django.utils.timezone import now

from intelligence.models import PrivateJob
from core.models import RevokedRefresh, SecurityEvent


class Command(BaseCommand):
    help = "Remove expired private jobs, obsolete JWT revocations and rate-limit logs older than seven days."

    def handle(self, **options):
        PrivateJob.objects.filter(expires__lte=now()).delete()
        RevokedRefresh.objects.filter(expires_at__lt=now()).delete()
        SecurityEvent.objects.filter(window__lt=now() - timedelta(days=7)).delete()
