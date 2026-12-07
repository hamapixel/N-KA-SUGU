from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    class Role(models.TextChoices):
        CLIENT = "client", "Client"
        MERCHANT = "merchant", "Commerçant"

    role = models.CharField(max_length=12, choices=Role.choices, default=Role.CLIENT)
    totp_secret_encrypted = models.TextField(blank=True, default="")
    totp_last_counter = models.BigIntegerField(default=-1)


class AuthAttempt(models.Model):
    key = models.CharField(max_length=64, primary_key=True)
    count = models.PositiveIntegerField(default=0)
    expires_at = models.DateTimeField(db_index=True)
