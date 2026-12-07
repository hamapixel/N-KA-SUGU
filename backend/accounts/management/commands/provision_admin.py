from getpass import getpass
import pyotp
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.management.base import BaseCommand, CommandError
from django.db import IntegrityError, transaction
from accounts.identity import normalize_phone, clean_name
from accounts.mfa import encrypt_secret
from accounts.models import User


class Command(BaseCommand):
    help = "Create a new superadmin with mandatory TOTP. Run in a private terminal."

    def handle(self, *args, **options):
        try:
            phone = normalize_phone(input("Téléphone : "))
            name = clean_name(input("Nom : "))
            password = getpass("Mot de passe : ")
            if password != getpass("Confirmer : "):
                raise ValueError("Mots de passe différents.")
            user = User(username=phone, first_name=name, is_staff=True, is_superuser=True)
            if len(password) > 128:
                raise ValueError("Mot de passe trop long.")
            validate_password(password, user)
            user.set_password(password)
            secret = pyotp.random_base32()
            user.totp_secret_encrypted = encrypt_secret(secret)
            with transaction.atomic():
                user.save(force_insert=True)
        except (ValueError, ValidationError, IntegrityError) as exc:
            raise CommandError("Création impossible : vérifie les données et le mot de passe.") from exc
        self.stdout.write("Compte créé. Ajouter la clé suivante dans ton application TOTP (type temporel, 6 chiffres, 30 s) :")
        self.stdout.write(secret)
        self.stdout.write("Ne partage pas cette clé et ne la publie pas dans une capture.")
