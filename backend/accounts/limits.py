from datetime import timedelta
from django.db import transaction
from django.utils import timezone
from django.utils.crypto import salted_hmac
from .models import AuthAttempt


def consume(scope, value, limit, minutes=15):
    key = salted_hmac("nkasugu-auth-limit", scope + ":" + value, algorithm="sha256").hexdigest()
    now = timezone.now()
    with transaction.atomic():
        item, _ = AuthAttempt.objects.select_for_update().get_or_create(
            key=key, defaults={"expires_at": now + timedelta(minutes=minutes)}
        )
        if item.expires_at <= now:
            item.count = 0
            item.expires_at = now + timedelta(minutes=minutes)
        if item.count >= limit:
            return False
        item.count += 1
        item.save(update_fields=["count", "expires_at"])
        return True


def allow_attempt(request, scope, phone=None):
    # Do not trust client-supplied X-Forwarded-For. Local proxy shares an IP.
    if not consume(scope + ":ip", request.META.get("REMOTE_ADDR", "unknown"), 100):
        return False
    return phone is None or consume(scope + ":phone", phone, 8)
