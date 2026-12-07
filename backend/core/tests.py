from unittest.mock import patch
from django.db import DatabaseError
from django.test import TestCase, override_settings
from django.urls import reverse

class HealthTests(TestCase):
    def test_live(self):
        self.assertEqual(self.client.get(reverse("health-live")).json(), {"status": "ok"})

    def test_ready(self):
        self.assertEqual(self.client.get(reverse("health-ready")).status_code, 200)

    def test_database_failure_does_not_leak_details(self):
        with patch("core.views.connection.cursor", side_effect=DatabaseError("private")):
            response = self.client.get(reverse("health-ready"))
        self.assertEqual(response.status_code, 503)
        self.assertEqual(response.json(), {"status": "unavailable"})

    def test_post_not_allowed(self):
        self.assertEqual(self.client.post(reverse("health-live")).status_code, 405)

    @override_settings(ALLOWED_HOSTS=["localhost"])
    def test_invalid_host(self):
        self.assertEqual(self.client.get(reverse("health-live"), HTTP_HOST="invalid.example").status_code, 400)

    def test_security_headers(self):
        response = self.client.get(reverse("health-live"))
        self.assertEqual(response.headers["X-Frame-Options"], "DENY")
        self.assertEqual(response.headers["X-Content-Type-Options"], "nosniff")
