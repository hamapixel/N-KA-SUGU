from datetime import timedelta
from django.test import TestCase, Client
from django.utils import timezone
from accounts.models import User
from merchants.models import Shop
from market_requests.models import ProductRequest
from .models import Offer, OfferEvent


class OfferTests(TestCase):
    def setUp(self):
        self.customer=User.objects.create_user(username="+22371111111")
        self.other=User.objects.create_user(username="+22372222222")
        self.seller=User.objects.create_user(username="+22373333333",role="merchant")
        self.seller2=User.objects.create_user(username="+22374444444",role="merchant")
        self.shop=Shop.objects.create(owner=self.seller,name="Shop",city="Bamako",district="Bozola",categories=["tools"],status="approved")
        self.shop2=Shop.objects.create(owner=self.seller2,name="Shop 2",city="Bamako",district="Bozola",categories=["tools"],status="approved")
        self.item=ProductRequest.objects.create(owner=self.customer,title="Brouettes",category="tools",quantity=20,city="Bamako")
        self.url=f"/api/v1/offers/{self.item.pk}/"

    def action(self,user,action,**data):
        self.client.force_login(user)
        return self.client.post(self.url+"change/",{"action":action,**data},content_type="application/json")

    def publish(self,user=None,**extra):
        return self.action(user or self.seller,"publish",**{"unit_price":10000,"availability":"available","version":0,**extra})

    def test_publish_total(self):
        response=self.publish()
        self.assertEqual(response.status_code,200)
        self.assertEqual(response.json()["offer"]["total"],200000)
        self.assertEqual(OfferEvent.objects.count(),1)

    def test_duplicate_and_revision(self):
        self.publish()
        self.assertEqual(self.publish().status_code,409)
        self.assertEqual(self.publish(version=1,unit_price=9000).status_code,200)
        self.assertEqual(Offer.objects.count(),1)

    def test_reject_invalid_price(self):
        for value in (0,True,1.5,1000000001):
            self.assertEqual(self.publish(unit_price=value).status_code,400)

    def test_customer_cannot_publish(self):
        self.assertEqual(self.publish(self.customer).status_code,404)

    def test_unapproved_or_wrong_category(self):
        self.shop.status="pending";self.shop.save()
        self.assertEqual(self.publish().status_code,404)
        self.shop.status="approved";self.shop.categories=["food"];self.shop.save()
        self.assertEqual(self.publish().status_code,404)

    def test_privacy(self):
        self.publish();self.publish(self.seller2,unit_price=9000)
        self.client.force_login(self.other)
        self.assertEqual(self.client.get(self.url).status_code,404)
        self.client.force_login(self.seller)
        self.assertEqual(len(self.client.get(self.url).json()["offers"]),1)
        self.client.force_login(self.customer)
        result=self.client.get(self.url).json()["offers"]
        self.assertEqual(len(result),2)
        self.assertEqual(result[0]["unit_price"],9000)
        self.assertNotIn("phone",result[0])

    def test_counter_and_selection(self):
        offer=self.publish().json()["offer"]
        self.publish(self.seller2)
        self.assertEqual(self.action(self.customer,"counter",offer_id=offer["id"],version=1,unit_price=8000).status_code,200)
        self.assertEqual(self.action(self.customer,"select",offer_id=offer["id"],version=2).status_code,409)
        self.assertEqual(self.action(self.seller,"accept_counter",version=2).status_code,200)
        result=self.action(self.customer,"select",offer_id=offer["id"],version=3)
        self.assertEqual(result.status_code,200)
        self.assertEqual(result.json()["offer"]["total"],160000)
        self.item.refresh_from_db()
        self.assertEqual(self.item.status,"closed")
        self.assertEqual(Offer.objects.filter(status="selected").count(),1)
        self.assertEqual(Offer.objects.filter(status="declined").count(),1)
        self.assertEqual(self.publish(self.seller2,version=2).status_code,409)

    def test_stale_selection(self):
        offer=self.publish().json()["offer"]
        self.publish(version=1,unit_price=12000)
        self.assertEqual(self.action(self.customer,"select",offer_id=offer["id"],version=1).status_code,409)

    def test_expired(self):
        self.item.expires_at=timezone.now()-timedelta(seconds=1);self.item.save()
        self.assertEqual(self.publish().status_code,409)

    def test_suspended_cannot_be_selected(self):
        offer=self.publish().json()["offer"]
        self.shop.status="suspended";self.shop.save()
        self.assertEqual(self.action(self.customer,"select",offer_id=offer["id"],version=1).status_code,409)

    def test_withdraw(self):
        self.publish()
        self.assertEqual(self.action(self.seller,"withdraw",version=1).json()["offer"]["status"],"withdrawn")

    def test_history(self):
        self.publish()
        self.client.force_login(self.seller)
        self.assertEqual(self.client.get("/api/v1/offers/mine/").json()["total"],1)

    def test_csrf(self):
        c=Client(enforce_csrf_checks=True)
        c.force_login(self.seller)
        self.assertEqual(c.post(self.url+"change/",{},content_type="application/json").status_code,403)
