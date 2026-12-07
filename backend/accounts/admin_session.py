from django.contrib.auth import logout
from django.utils.crypto import constant_time_compare, salted_hmac
from django.http import JsonResponse


def mfa_version(user):
    return salted_hmac("nkasugu-admin-mfa", user.totp_secret_encrypted, algorithm="sha256").hexdigest()


def valid_admin_session(request, user):
    marker = request.session.get("admin_mfa_version")
    return bool(user.is_superuser and user.totp_secret_encrypted and request.session.get("admin_mfa") is True and isinstance(marker, str) and constant_time_compare(marker, mfa_version(user)))


class AdminSessionMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        if request.user.is_authenticated and (request.user.is_staff or request.user.is_superuser):
            if not valid_admin_session(request, request.user):
                logout(request)
        return self.get_response(request)


class UploadSizeMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        if request.path.startswith("/api/v1/merchants/") and request.method == "POST":
            try:
                size = int(request.META.get("CONTENT_LENGTH") or "0")
            except ValueError:
                return JsonResponse({"error": "Taille invalide."}, status=400)
            if size > 2 * 1024 * 1024 + 65536:
                return JsonResponse({"error": "Fichier trop volumineux."}, status=413)
        return self.get_response(request)
