import json
from django.contrib.auth import authenticate, login, logout, update_session_auth_hash
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction
from django.http import JsonResponse
from django.middleware.csrf import get_token
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import csrf_protect
from django.views.decorators.http import require_GET, require_POST
from .identity import normalize_phone, clean_name
from .limits import allow_attempt
from .mfa import verify_admin_totp
from .admin_session import mfa_version, valid_admin_session
from .models import User


def error(message, status=400):
    return JsonResponse({"error": message}, status=status)


def csrf_failure(request, reason=""):
    return error("Session expirée. Actualise la page.", 403)


def payload(request):
    if request.content_type != "application/json":
        raise ValueError("Format invalide.")
    try:
        data = json.loads(request.body)
    except (ValueError, UnicodeError):
        raise ValueError("Format invalide.")
    if not isinstance(data, dict):
        raise ValueError("Format invalide.")
    return data


def password_value(data, key="password"):
    value = data.get(key)
    if not isinstance(value, str) or not 1 <= len(value) <= 128:
        raise ValueError("Mot de passe invalide.")
    return value


def profile(user):
    return {"id": user.pk, "phone": user.username, "name": user.first_name,
            "role": "admin" if user.is_superuser else user.role,
            "phone_verified": False}


def current_user(request, admin=False):
    user = request.user
    if not user.is_authenticated or not user.is_active:
        return None
    if admin:
        return user if valid_admin_session(request, user) else None
    return user if not user.is_staff and not user.is_superuser else None


@never_cache
@require_GET
def csrf(request):
    return JsonResponse({"csrf": get_token(request)})


@never_cache
@require_POST
@csrf_protect
def register(request):
    if request.user.is_authenticated:
        return error("Déconnecte-toi avant de créer un compte.", 409)
    try:
        data = payload(request)
        phone = normalize_phone(data.get("phone"))
        name = clean_name(data.get("name"))
        password = password_value(data)
        role = data.get("role")
        if role not in (User.Role.CLIENT, User.Role.MERCHANT):
            raise ValueError("Type de compte invalide.")
    except ValueError as exc:
        return error(str(exc))
    if not allow_attempt(request, "register", phone):
        return error("Trop de tentatives. Réessaie plus tard.", 429)
    user = User(username=phone, first_name=name, role=role)
    try:
        validate_password(password, user)
    except ValidationError:
        return error("Choisis un mot de passe robuste de 12 caractères minimum.")
    user.set_password(password)
    try:
        with transaction.atomic():
            user.save(force_insert=True)
    except IntegrityError:
        return error("Impossible de créer ce compte. Essaie de te connecter.", 409)
    login(request, user, backend="django.contrib.auth.backends.ModelBackend")
    return JsonResponse({"user": profile(user)}, status=201)


def sign_in(request, admin):
    try:
        data = payload(request)
        phone = normalize_phone(data.get("phone"))
        password = password_value(data)
    except ValueError:
        return error("Identifiants incorrects.", 401)
    if not allow_attempt(request, "admin-login" if admin else "login", phone):
        return error("Trop de tentatives. Réessaie dans 15 minutes.", 429)
    user = authenticate(request, username=phone, password=password)
    if user is None:
        return error("Identifiants incorrects.", 401)
    if admin:
        if not user.is_superuser or not verify_admin_totp(user.pk, data.get("otp")):
            return error("Identifiants incorrects.", 401)
    elif user.is_staff or user.is_superuser:
        return error("Identifiants incorrects.", 401)
    # Flush any earlier session, including an admin MFA marker.
    logout(request)
    login(request, user)
    if admin:
        request.session["admin_mfa"] = True
        request.session["admin_mfa_version"] = mfa_version(user)
        request.session.set_expiry(3600)
    return JsonResponse({"user": profile(user)})


@never_cache
@require_POST
@csrf_protect
def login_view(request):
    return sign_in(request, False)


@never_cache
@require_POST
@csrf_protect
def admin_login(request):
    return sign_in(request, True)


@never_cache
@require_GET
def me(request):
    user = current_user(request)
    return JsonResponse({"user": profile(user)}) if user else error("Connexion requise.", 401)


@never_cache
@require_GET
def admin_me(request):
    user = current_user(request, admin=True)
    return JsonResponse({"user": profile(user)}) if user else error("Connexion requise.", 401)


@never_cache
@require_POST
@csrf_protect
def logout_view(request):
    logout(request)
    return JsonResponse({"ok": True})


@never_cache
@require_POST
@csrf_protect
def update_profile(request):
    user = current_user(request)
    if user is None:
        return error("Connexion requise.", 401)
    try:
        user.first_name = clean_name(payload(request).get("name"))
    except ValueError as exc:
        return error(str(exc))
    user.save(update_fields=["first_name"])
    return JsonResponse({"user": profile(user)})


@never_cache
@require_POST
@csrf_protect
def change_password(request):
    user = current_user(request)
    if user is None:
        return error("Connexion requise.", 401)
    if not allow_attempt(request, "password", user.username):
        return error("Trop de tentatives. Réessaie plus tard.", 429)
    try:
        data = payload(request)
        old = password_value(data, "old_password")
        new = password_value(data, "new_password")
        if not user.check_password(old):
            return error("Mot de passe actuel incorrect.")
        validate_password(new, user)
    except (ValueError, ValidationError):
        return error("Choisis un mot de passe robuste de 12 caractères minimum.")
    user.set_password(new)
    user.save(update_fields=["password"])
    update_session_auth_hash(request, user)
    return JsonResponse({"ok": True})
