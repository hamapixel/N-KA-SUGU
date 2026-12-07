import pyotp
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from accounts.identity import normalize_phone
from accounts.mfa import encrypt_secret
from accounts.models import User


class Command(BaseCommand):
    help = "Replace a compromised admin TOTP secret and invalidate previous MFA sessions."

    def handle(self, *args, **options):
        try:
            phone = normalize_phone(input("Téléphone du Superadmin : "))
            with transaction.atomic():
                user = User.objects.select_for_update().get(username=phone, is_superuser=True, is_active=True)
                secret = pyotp.random_base32()
                user.totp_secret_encrypted = encrypt_secret(secret)
                user.totp_last_counter = -1
                user.save(update_fields=["totp_secret_encrypted", "totp_last_counter"])
        except (ValueError, User.DoesNotExist) as exc:
            raise CommandError("Superadmin introuvable.") from exc
        self.stdout.write("Ancienne clé invalidée. Ajoute la nouvelle clé dans ton application TOTP :")
        self.stdout.write(secret)
        self.stdout.write("Ne partage pas cette clé, même dans une capture.")
