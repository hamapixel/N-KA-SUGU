from io import BytesIO
from unittest.mock import patch
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from django.test import TestCase, Client
from PIL import Image
from accounts.admin_session import mfa_version
from accounts.mfa import encrypt_secret
from accounts.models import User
from .models import Shop, ShopReview

BASE = "/api/v1/merchants/"
DATA = {"name":"Boutique Test", "city":"Bamako", "district":"Bozola", "categories":["phones"], "document_type":"rccm"}
PDF = b"%PDF-1.4\n%%EOF"


class MerchantTests(TestCase):
    def setUp(self):
        self.owner = User.objects.create_user(username="+22370111111", role="merchant")
        self.other = User.objects.create_user(username="+22370222222", role="merchant")
        self.customer = User.objects.create_user(username="+22370333333")
        self.admin = User.objects.create_superuser(username="+22370444444", password="Strong-Test-Password!42", totp_secret_encrypted=encrypt_secret("JBSWY3DPEHPK3PXP"))
        self.client.force_login(self.owner)

    def post(self, path, data):
        return self.client.post(BASE + path, data, content_type="application/json")

    def save(self):
        return self.post("save/", DATA)

    def document(self):
        return self.client.post(BASE+"upload/document/", {"file":SimpleUploadedFile("doc.pdf",PDF,content_type="application/pdf")})

    def pending(self):
        self.save()
        self.document()
        response = self.post("submit/", {})
        self.assertEqual(response.status_code, 200)
        return Shop.objects.get(owner=self.owner)

    def admin_login(self):
        self.client.force_login(self.admin)
        session = self.client.session
        session["admin_mfa"] = True
        session["admin_mfa_version"] = mfa_version(self.admin)
        session.save()

    def test_draft_and_one_shop(self):
        self.assertIsNone(self.client.get(BASE+"mine/").json()["shop"])
        self.assertEqual(self.save().status_code,200)
        self.assertEqual(self.save().status_code,200)
        self.assertEqual(Shop.objects.count(),1)
        self.assertEqual(Shop.objects.get().status,"draft")

    def test_reject_invalid_categories(self):
        self.assertEqual(self.post("save/",{**DATA,"categories":["fake"]}).status_code,400)

    def test_client_cannot_create(self):
        self.client.force_login(self.customer)
        self.assertEqual(self.save().status_code,403)

    def test_anonymous_cannot_read(self):
        self.client.logout()
        self.assertEqual(self.client.get(BASE+"mine/").status_code,403)

    def test_document_required(self):
        self.save()
        self.assertEqual(self.post("submit/",{}).status_code,400)

    def test_bad_pdf(self):
        self.save()
        r=self.client.post(BASE+"upload/document/",{"file":SimpleUploadedFile("bad.pdf",b"not a pdf")})
        self.assertEqual(r.status_code,400)

    def test_image_reencoded(self):
        self.save()
        buffer=BytesIO()
        Image.new("RGB",(30,20),"red").save(buffer,format="PNG")
        r=self.client.post(BASE+"upload/logo/",{"file":SimpleUploadedFile("logo.png",buffer.getvalue())})
        self.assertEqual(r.status_code,200)
        item=Shop.objects.get().assets.get(kind="logo")
        self.assertEqual(item.content_type,"image/jpeg")
        self.assertTrue(bytes(item.data).startswith(b"\xff\xd8"))

    def test_private_document(self):
        shop=self.pending()
        path=BASE+f"assets/{shop.id}/document/"
        r=self.client.get(path)
        self.assertEqual(r.status_code,200)
        self.assertTrue(r["Content-Disposition"].startswith("attachment"))
        self.client.force_login(self.other)
        self.assertEqual(self.client.get(path).status_code,404)

    def test_pending_locked(self):
        self.pending()
        self.assertEqual(self.save().status_code,409)
        self.assertEqual(self.document().status_code,409)

    def test_merchant_cannot_review(self):
        shop=self.pending()
        self.assertEqual(self.post(f"admin/{shop.id}/review/",{"action":"approve"}).status_code,403)

    def test_admin_requires_mfa(self):
        self.client.force_login(self.admin)
        self.assertEqual(self.client.get(BASE+"admin/").status_code,403)

    def test_approve_suspend_resume(self):
        shop=self.pending()
        self.admin_login()
        self.assertEqual(self.client.get(BASE+"admin/?status=pending").json()["total"],1)
        path=f"admin/{shop.id}/review/"
        self.assertEqual(self.post(path,{"action":"approve"}).status_code,200)
        self.assertEqual(self.post(path,{"action":"approve"}).status_code,409)
        self.assertEqual(self.post(path,{"action":"suspend"}).status_code,400)
        self.assertEqual(self.post(path,{"action":"suspend","note":"Contrôle"}).status_code,200)
        self.assertEqual(self.post(path,{"action":"resume"}).status_code,200)
        self.assertEqual(ShopReview.objects.count(),3)

    def test_reject_and_resubmit(self):
        shop=self.pending()
        self.admin_login()
        self.assertEqual(self.post(f"admin/{shop.id}/review/",{"action":"reject","note":"Document illisible"}).status_code,200)
        self.client.force_login(self.owner)
        self.assertEqual(self.client.get(BASE+"mine/").json()["shop"]["review_note"],"Document illisible")
        self.assertEqual(self.save().status_code,200)
        self.assertEqual(self.post("submit/",{}).status_code,200)

    def test_csrf_required(self):
        c=Client(enforce_csrf_checks=True)
        c.force_login(self.owner)
        self.assertEqual(c.post(BASE+"save/",DATA,content_type="application/json").status_code,403)

    def test_rotated_admin_session_invalid(self):
        self.admin_login()
        self.assertEqual(self.client.get(BASE+"admin/").status_code,200)
        with patch("builtins.input",return_value=self.admin.username), patch("sys.stdout",new_callable=__import__("io").StringIO):
            call_command("rotate_admin_totp")
        self.admin.refresh_from_db()
        self.assertEqual(self.admin.totp_last_counter,-1)
        self.assertEqual(self.client.get(BASE+"admin/").status_code,403)
