from datetime import timedelta
from django.conf import settings
from django.db import models
from django.utils import timezone


def default_expiration():
    return timezone.now() + timedelta(days=7)


class ProductRequest(models.Model):
    class Status(models.TextChoices):
        OPEN = "open", "Ouverte"
        CLOSED = "closed", "Terminée"
        CANCELLED = "cancelled", "Annulée"

    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="product_requests")
    title = models.CharField(max_length=160)
    category = models.CharField(max_length=20)
    description = models.CharField(max_length=600, blank=True)
    quantity = models.PositiveIntegerField(default=1)
    unit = models.CharField(max_length=12, default="piece")
    city = models.CharField(max_length=80)
    district = models.CharField(max_length=80, blank=True)
    status = models.CharField(max_length=12, choices=Status.choices, default=Status.OPEN)
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField(default=default_expiration)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        indexes = [
            models.Index(fields=["owner", "-created_at"], name="req_owner_created_idx"),
            models.Index(fields=["status", "category", "expires_at"], name="req_matching_idx"),
        ]
        constraints = [
            models.CheckConstraint(condition=models.Q(quantity__gte=1, quantity__lte=1000000), name="req_quantity_range"),
        ]
