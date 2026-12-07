from datetime import timedelta
from django.test import TestCase, Client
from django.utils import timezone
from accounts.models import User
from merchants.models import Shop
from .models import ProductRequest

BASE = "/api/v1/requests/"
DATA = {"title":"Brouettes Top Lion","category":"tools","description":"Roues solides","quantity":20,"unit":"piece","city":"Bamako","district":"Bozola"}


class RequestTests(TestCase):
    def setUp(self):
        self.owner = User.objects.create_user(username="+22371000001")
        self.other = User.objects.create_user(username="+22371000002")
        self.merchant = User.objects.create_user(username="+22371000003", role="merchant")
        self.shop = Shop.objects.create(owner=self.merchant, name="Test", city="Bamako", district="Bozola", categories=["tools"], status="approved")
        self.client.force_login(self.owner)

    def post(self, path, data):
        return self.client.post(BASE+path,data,content_type="application/json")

    def create(self, **extra):
        return self.post("create/", {**DATA, **extra})

    def item(self, **extra):
        return ProductRequest.objects.create(owner=self.owner, **{**DATA, **extra})

    def test_create(self):
        r=self.create()
        self.assertEqual(r.status_code,201)
        item=ProductRequest.objects.get()
        self.assertEqual(item.owner,self.owner)
        self.assertEqual(item.quantity,20)
        self.assertEqual(r.json()["request"]["status"],"open")

    def test_owner_cannot_be_overridden(self):
        self.assertEqual(self.create(owner_id=self.other.pk,status="closed").status_code,201)
        self.assertEqual(ProductRequest.objects.get().owner,self.owner)
        self.assertEqual(ProductRequest.objects.get().status,"open")

    def test_validation(self):
        for bad in ({"quantity":0},{"quantity":True},{"quantity":1.5},{"quantity":1000001},{"unit":"fake"},{"category":"fake"},{"city":""},{"title":" "},{"title":"x"*161}):
            self.assertEqual(self.create(**bad).status_code,400)

    def test_duplicate(self):
        self.assertEqual(self.create().status_code,201)
        self.assertEqual(self.create().status_code,409)
        self.assertEqual(ProductRequest.objects.count(),1)

    def test_anonymous_denied(self):
        self.client.logout()
        self.assertEqual(self.create().status_code,403)
        self.assertEqual(self.client.get(BASE+"mine/").status_code,403)

    def test_merchant_cannot_create(self):
        self.client.force_login(self.merchant)
        self.assertEqual(self.create().status_code,403)

    def test_client_history_is_private(self):
        self.item()
        self.client.force_login(self.other)
        self.assertEqual(self.client.get(BASE+"mine/").json()["total"],0)

    def test_owner_can_close(self):
        item=self.item()
        self.assertEqual(self.post(f"{item.pk}/finish/",{"action":"close"}).status_code,200)
        self.assertEqual(self.post(f"{item.pk}/finish/",{"action":"cancel"}).status_code,409)
        item.refresh_from_db()
        self.assertEqual(item.status,"closed")

    def test_owner_can_cancel(self):
        item=self.item()
        self.assertEqual(self.post(f"{item.pk}/finish/",{"action":"cancel"}).json()["request"]["status"],"cancelled")

    def test_other_cannot_close(self):
        item=self.item()
        self.client.force_login(self.other)
        self.assertEqual(self.post(f"{item.pk}/finish/",{"action":"close"}).status_code,404)

    def test_inbox_matching_and_private(self):
        wanted=self.item()
        self.item(title="Moto",category="motos")
        self.item(title="Closed",status="closed")
        self.item(title="Expired",expires_at=timezone.now()-timedelta(seconds=1))
        self.client.force_login(self.merchant)
        r=self.client.get(BASE+"inbox/")
        self.assertEqual(r.status_code,200)
        self.assertEqual(r.json()["total"],1)
        result=r.json()["requests"][0]
        self.assertEqual(result["id"],wanted.pk)
        self.assertNotIn("owner",result)
        self.assertNotIn("phone",result)

    def test_unapproved_merchant_denied(self):
        self.client.force_login(self.merchant)
        for status in ("draft","pending","suspended","rejected"):
            self.shop.status=status
            self.shop.save()
            self.assertEqual(self.client.get(BASE+"inbox/").status_code,403)

    def test_client_cannot_read_inbox(self):
        self.assertEqual(self.client.get(BASE+"inbox/").status_code,403)

    def test_expiration(self):
        item=self.item(expires_at=timezone.now()-timedelta(seconds=1))
        self.assertEqual(self.client.get(BASE+"mine/?status=expired").json()["requests"][0]["status"],"expired")
        self.assertEqual(self.post(f"{item.pk}/finish/",{"action":"close"}).status_code,409)

    def test_filters(self):
        self.item()
        self.item(title="Cable",city="Sikasso")
        self.client.force_login(self.merchant)
        self.assertEqual(self.client.get(BASE+"inbox/?q=brouettes").json()["total"],1)
        self.assertEqual(self.client.get(BASE+"inbox/?city=sikasso").json()["total"],1)
        self.assertEqual(self.client.get(BASE+"inbox/?category=motos").json()["total"],0)

    def test_pagination(self):
        for i in range(13):
            self.item(title=f"Article {i}")
        self.assertEqual(len(self.client.get(BASE+"mine/").json()["requests"]),12)
        self.assertEqual(len(self.client.get(BASE+"mine/?page=2").json()["requests"]),1)

    def test_csrf(self):
        c=Client(enforce_csrf_checks=True)
        c.force_login(self.owner)
        self.assertEqual(c.post(BASE+"create/",DATA,content_type="application/json").status_code,403)

    def test_active_limit(self):
        for i in range(30):
            self.item(title=f"Article {i}")
        self.assertEqual(self.create().status_code,409)

    def test_rate_limit(self):
        for i in range(20):
            self.assertEqual(self.create(title=f"Article {i}").status_code,201)
        self.assertEqual(self.create().status_code,429)

    def test_inactive_owner_hidden(self):
        self.item()
        self.owner.is_active=False
        self.owner.save()
        self.client.force_login(self.merchant)
        self.assertEqual(self.client.get(BASE+"inbox/").json()["total"],0)
