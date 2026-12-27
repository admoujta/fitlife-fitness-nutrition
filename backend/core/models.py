from django.db import models


class SecurityEvent(models.Model):
    """Aggregated per fixed time window. Never store tokens, usernames or raw IPs."""
    scope = models.CharField(max_length=20)
    subject = models.CharField(max_length=64)
    window = models.DateTimeField()
    requests = models.PositiveIntegerField(default=0)
    refused = models.PositiveIntegerField(default=0)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["scope", "subject", "window"], name="security_bucket"),
        ]
        indexes = [models.Index(fields=["window"])]


class RevokedRefresh(models.Model):
    jti = models.CharField(max_length=64, primary_key=True)
    expires_at = models.DateTimeField(db_index=True)
