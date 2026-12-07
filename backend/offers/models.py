from django.db import models
from django.db.models import Q


class Offer(models.Model):
    class Status(models.TextChoices):
        OFFERED = "offered", "Proposée"
        COUNTERED = "countered", "Contre-proposition"
        SELECTED = "selected", "Retenue"
        WITHDRAWN = "withdrawn", "Retirée"
        DECLINED = "declined", "Non retenue"

    request = models.ForeignKey("market_requests.ProductRequest", on_delete=models.PROTECT, related_name="offers")
    shop = models.ForeignKey("merchants.Shop", on_delete=models.PROTECT, related_name="offers")
    unit_price = models.PositiveBigIntegerField()
    counter_price = models.PositiveBigIntegerField(null=True, blank=True)
    availability = models.CharField(max_length=12, default="available")
    note = models.CharField(max_length=300, blank=True)
    status = models.CharField(max_length=12, choices=Status.choices, default=Status.OFFERED)
    version = models.PositiveIntegerField(default=1)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["request", "shop"], name="one_offer_per_shop"),
            models.UniqueConstraint(fields=["request"], condition=Q(status="selected"), name="one_selected_offer"),
            models.CheckConstraint(condition=Q(unit_price__gte=1, unit_price__lte=1000000000), name="offer_price_range"),
            models.CheckConstraint(condition=Q(counter_price__isnull=True) | Q(counter_price__gte=1, counter_price__lte=1000000000), name="counter_price_range"),
        ]


class OfferEvent(models.Model):
    offer = models.ForeignKey(Offer, on_delete=models.PROTECT, related_name="events")
    action = models.CharField(max_length=24)
    unit_price = models.PositiveBigIntegerField()
    counter_price = models.PositiveBigIntegerField(null=True)
    created_at = models.DateTimeField(auto_now_add=True)
