from datetime import timedelta

from django.core.management.base import BaseCommand
from django.utils.timezone import now

from core.models import RevokedRefresh, SecurityEvent


class Command(BaseCommand):
    help = "Expire rate-limit logs older than seven days and obsolete JWT revocations."

    def handle(self, **options):
        RevokedRefresh.objects.filter(expires_at__lt=now()).delete()
        SecurityEvent.objects.filter(window__lt=now() - timedelta(days=7)).delete()
