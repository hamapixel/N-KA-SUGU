from django.conf import settings
from django.db import models


class Shop(models.Model):
    class Status(models.TextChoices):
        DRAFT = "draft", "Brouillon"
        PENDING = "pending", "En vérification"
        APPROVED = "approved", "Approuvée"
        REJECTED = "rejected", "À corriger"
        SUSPENDED = "suspended", "Suspendue"

    owner = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="shop")
    name = models.CharField(max_length=100)
    city = models.CharField(max_length=80)
    district = models.CharField(max_length=80)
    address = models.CharField(max_length=200, blank=True)
    categories = models.JSONField(default=list)
    hours = models.CharField(max_length=160, blank=True)
    document_type = models.CharField(max_length=10, blank=True)
    status = models.CharField(max_length=12, choices=Status.choices, default=Status.DRAFT, db_index=True)
    review_note = models.CharField(max_length=300, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)


class ShopAsset(models.Model):
    shop = models.ForeignKey(Shop, on_delete=models.CASCADE, related_name="assets")
    kind = models.CharField(max_length=10)
    data = models.BinaryField()
    content_type = models.CharField(max_length=30)
    class Meta:
        constraints = [models.UniqueConstraint(fields=["shop", "kind"], name="unique_shop_asset_kind")]


class ShopReview(models.Model):
    shop = models.ForeignKey(Shop, on_delete=models.PROTECT, related_name="reviews")
    reviewer = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    old_status = models.CharField(max_length=12)
    new_status = models.CharField(max_length=12)
    note = models.CharField(max_length=300, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
