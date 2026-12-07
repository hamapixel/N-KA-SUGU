import time
import pyotp
from django.test import TestCase, Client
from django.contrib.auth import get_user_model
from .identity import normalize_phone
from .mfa import encrypt_secret
from .models import AuthAttempt

User = get_user_model()
BASE = "/api/v1/auth/"
PASSWORD = "Long-Secret!Example42"


class AuthTests(TestCase):
    def post(self, endpoint, data):
        return self.client.post(BASE + endpoint, data, content_type="application/json")

    def register(self, **extra):
        data = {"phone": "76123456", "name": "Awa Traoré", "password": PASSWORD, "role": "client"}
        data.update(extra)
        return self.post("register/", data)

    def test_normalize(self):
        self.assertEqual(normalize_phone("+223 76 12 34 56"), "+22376123456")
        self.assertEqual(normalize_phone("0022376123456"), "+22376123456")
        with self.assertRaises(ValueError):
            normalize_phone("+22176123456")

    def test_register_session(self):
        response = self.register()
        self.assertEqual(response.status_code, 201)
        self.assertEqual(self.client.get(BASE + "me/").json()["user"]["role"], "client")
        self.assertFalse(response.json()["user"]["phone_verified"])
        self.assertTrue(User.objects.get().check_password(PASSWORD))

    def test_merchant(self):
        self.assertEqual(self.register(role="merchant").json()["user"]["role"], "merchant")

    def test_cannot_register_admin(self):
        self.assertEqual(self.register(role="admin", is_superuser=True).status_code, 400)
        self.assertEqual(User.objects.count(), 0)

    def test_extra_privilege_ignored(self):
        self.assertEqual(self.register(is_superuser=True, is_staff=True).status_code, 201)
        self.assertFalse(User.objects.get().is_superuser)

    def test_weak_password(self):
        self.assertEqual(self.register(password="123").status_code, 400)

    def test_duplicate_phone(self):
        self.register()
        self.post("logout/", {})
        self.assertEqual(self.register(phone="+22376123456").status_code, 409)
        self.assertEqual(User.objects.count(), 1)

    def test_login_logout(self):
        self.register()
        self.post("logout/", {})
        self.assertEqual(self.client.get(BASE + "me/").status_code, 401)
        self.assertEqual(self.post("login/", {"phone": "76123456", "password": PASSWORD}).status_code, 200)

    def test_wrong_password(self):
        self.register()
        self.post("logout/", {})
        self.assertEqual(self.post("login/", {"phone": "76123456", "password": "wrong"}).status_code, 401)

    def test_rate_limit(self):
        for _ in range(8):
            self.assertEqual(self.post("login/", {"phone": "76123456", "password": "wrong"}).status_code, 401)
        self.assertEqual(self.post("login/", {"phone": "76123456", "password": "wrong"}).status_code, 429)
        self.assertTrue(AuthAttempt.objects.exists())

    def test_profile(self):
        self.register()
        self.assertEqual(self.post("profile/", {"name": "Awa Diallo", "role": "admin"}).json()["user"]["name"], "Awa Diallo")
        self.assertEqual(User.objects.get().role, "client")

    def test_password_change(self):
        self.register()
        self.assertEqual(self.post("password/", {"old_password": PASSWORD, "new_password": "Another-Strong!Pass42"}).status_code, 200)
        self.assertTrue(User.objects.get().check_password("Another-Strong!Pass42"))
        self.assertEqual(self.client.get(BASE + "me/").status_code, 200)

    def test_anonymous_profile(self):
        self.assertEqual(self.post("profile/", {"name": "Awa"}).status_code, 401)

    def test_csrf(self):
        c = Client(enforce_csrf_checks=True)
        self.assertEqual(c.post(BASE + "login/", {}, content_type="application/json").status_code, 403)
        token = c.get(BASE + "csrf/").json()["csrf"]
        self.assertEqual(c.post(BASE + "register/", {"phone":"76123456","name":"Awa Traore","password":PASSWORD,"role":"client"}, content_type="application/json", HTTP_X_CSRFTOKEN=token).status_code, 201)

    def test_admin_scope_and_replay(self):
        secret = pyotp.random_base32()
        User.objects.create_superuser(username="+22370123456", password=PASSWORD, totp_secret_encrypted=encrypt_secret(secret))
        data = {"phone":"70123456", "password":PASSWORD}
        self.assertEqual(self.post("login/", data).status_code, 401)
        self.assertEqual(self.post("admin/login/", data).status_code, 401)
        code = pyotp.TOTP(secret).at(int(time.time()))
        self.assertEqual(self.post("admin/login/", {**data,"otp":code}).status_code, 200)
        self.assertEqual(self.client.get(BASE + "me/").status_code, 401)
        self.assertEqual(self.client.get(BASE + "admin/me/").status_code, 200)
        self.post("logout/", {})
        self.assertEqual(self.post("admin/login/", {**data,"otp":code}).status_code, 401)

    def test_client_cannot_admin_login(self):
        self.register()
        self.assertEqual(self.post("admin/login/", {"phone":"76123456","password":PASSWORD,"otp":"123456"}).status_code, 401)
        self.assertEqual(self.client.get(BASE + "admin/me/").status_code, 401)
