import base64
import hashlib
import time
import pyotp
from cryptography.fernet import Fernet, InvalidToken
from django.conf import settings
from django.db import transaction
from .models import User


def cipher():
    key = hashlib.sha256(("nkasugu-totp:" + settings.SECRET_KEY).encode()).digest()
    return Fernet(base64.urlsafe_b64encode(key))


def encrypt_secret(secret):
    return cipher().encrypt(secret.encode()).decode()


def verify_admin_totp(user_id, code):
    if not isinstance(code, str) or len(code) != 6 or not code.isascii() or not code.isdigit():
        return False
    with transaction.atomic():
        user = User.objects.select_for_update().get(pk=user_id)
        if not user.is_active or not user.is_superuser or not user.totp_secret_encrypted:
            return False
        try:
            secret = cipher().decrypt(user.totp_secret_encrypted.encode()).decode()
        except InvalidToken:
            return False
        totp = pyotp.TOTP(secret)
        current = int(time.time()) // totp.interval
        for counter in (current, current - 1, current + 1):
            if counter > user.totp_last_counter and totp.verify(code, for_time=counter * totp.interval):
                user.totp_last_counter = counter
                user.save(update_fields=["totp_last_counter"])
                return True
    return False
