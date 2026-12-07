from django.core.paginator import Paginator
from django.db import transaction
from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_GET, require_POST
from accounts.views import current_user, error, payload
from accounts.limits import consume
from merchants.models import Shop
from merchants.validation import text
from market_requests.models import ProductRequest
from market_requests.views import serialize as serialize_request
from .models import Offer, OfferEvent


def price(value):
    if type(value) is not int or not 1 <= value <= 1000000000:
        raise ValueError("Prix unitaire entier de 1 à 1 000 000 000 FCFA.")
    return value


def is_open(item):
    return item.status == "open" and item.expires_at > timezone.now() and item.owner.is_active


def eligible(shop, item):
    return shop.status == "approved" and shop.owner.is_active and item.category in shop.categories


def serialize(offer, item, history=False):
    shop = offer.shop
    data = {
        "id": offer.pk, "shop_name": shop.name, "city": shop.city, "district": shop.district,
        "unit_price": offer.unit_price, "counter_price": offer.counter_price,
        "total": offer.unit_price * item.quantity, "availability": offer.availability,
        "status": offer.status, "note": offer.note, "version": offer.version,
        "actionable": is_open(item) and eligible(shop, item),
        "updated_at": offer.updated_at.isoformat(),
    }
    if history:
        data["events"] = list(offer.events.order_by("-id").values("action","unit_price","counter_price","created_at")[:20])
    return data


def log(offer, action):
    OfferEvent.objects.create(offer=offer, action=action, unit_price=offer.unit_price, counter_price=offer.counter_price)


@never_cache
@require_GET
def detail(request, request_id):
    user = current_user(request)
    if not user:
        return error("Connexion requise.", 403)
    item = ProductRequest.objects.select_related("owner").filter(pk=request_id).first()
    if not item:
        return error("Demande introuvable.", 404)
    offers = Offer.objects.filter(request=item).select_related("shop", "shop__owner")
    if user.role == "client" and item.owner_id == user.pk:
        # Existing offers remain visible as history, even if a shop is suspended.
        items = offers.order_by("unit_price", "id")
    elif user.role == "merchant":
        shop = Shop.objects.filter(owner=user).first()
        if not shop:
            return error("Accès refusé.", 403)
        items = offers.filter(shop=shop)
        if not items.exists() and not (is_open(item) and eligible(shop,item)):
            return error("Demande introuvable.", 404)
        if not eligible(shop,item):
            return error("Boutique non autorisée.", 403)
    else:
        return error("Demande introuvable.", 404)
    return JsonResponse({"request":serialize_request(item,timezone.now()),"offers":[serialize(o,item,True) for o in items]})


@never_cache
@require_GET
def mine(request):
    user=current_user(request)
    if not user or user.role!="merchant":
        return error("Accès commerçant requis.",403)
    shop=Shop.objects.filter(owner=user,status="approved").first()
    if not shop:
        return error("Boutique approuvée requise.",403)
    query=Offer.objects.filter(shop=shop).select_related("request","request__owner","shop","shop__owner").order_by("-updated_at","-id")
    page=Paginator(query,12).get_page(request.GET.get("page",1))
    return JsonResponse({"offers":[{"request":serialize_request(o.request,timezone.now()),"offer":serialize(o,o.request)} for o in page],"page":page.number,"pages":page.paginator.num_pages,"total":page.paginator.count})


@never_cache
@require_POST
def change(request, request_id):
    user=current_user(request)
    if not user or user.role not in ("client","merchant"):
        return error("Accès refusé.",403)
    try:
        data=payload(request)
        action=data.get("action")
        if action not in ("publish","withdraw","accept_counter","counter","select"):
            raise ValueError("Action invalide.")
        version=data.get("version",0)
        if type(version) is not int or version<0:
            raise ValueError("Version invalide.")
        if action in ("publish","counter"):
            new_price=price(data.get("unit_price"))
        if action=="publish":
            availability=data.get("availability")
            if availability not in ("available","on_order"):
                raise ValueError("Disponibilité invalide.")
            note=text(data.get("note",""),300)
    except ValueError as exc:
        return error(str(exc))
    if not consume("offer-change",str(user.pk),60):
        return error("Trop de tentatives. Réessaie plus tard.",429)
    with transaction.atomic():
        item=ProductRequest.objects.select_for_update().select_related("owner").filter(pk=request_id).first()
        if not item:
            return error("Demande introuvable.",404)
        if user.role=="merchant":
            if action not in ("publish","withdraw","accept_counter"):
                return error("Accès refusé.",403)
            shop=Shop.objects.select_for_update().filter(owner=user).first()
            if not shop or not eligible(shop,item):
                return error("Demande introuvable.",404)
            offer=Offer.objects.select_for_update().filter(request=item,shop=shop).first()
        else:
            if item.owner_id!=user.pk or action not in ("counter","select"):
                return error("Demande introuvable.",404)
            offer_id=data.get("offer_id")
            if type(offer_id) is not int or offer_id<1:
                return error("Offre invalide.")
            offer=Offer.objects.select_for_update().filter(request=item,pk=offer_id).first()
            if not offer:
                return error("Offre introuvable.",404)
            shop=Shop.objects.select_for_update().get(pk=offer.shop_id)
            if not eligible(shop,item):
                return error("Cette boutique n'est plus autorisée.",409)
        if not is_open(item):
            return error("Cette demande n'est plus ouverte.",409)
        if offer is None:
            if action!="publish" or version!=0:
                return error("Offre introuvable.",409)
            if Offer.objects.filter(request=item).count()>=100:
                return error("Cette demande a atteint sa limite d'offres.",409)
            offer=Offer.objects.create(request=item,shop=shop,unit_price=new_price,availability=availability,note=note)
        else:
            if offer.version!=version:
                return error("Offre modifiée. Actualise avant de continuer.",409)
            if action=="publish":
                if offer.status not in ("offered","countered","withdrawn"):
                    return error("Offre non modifiable.",409)
                offer.unit_price=new_price
                offer.availability=availability
                offer.note=note
                offer.counter_price=None
                offer.status="offered"
            elif action=="withdraw" and offer.status in ("offered","countered"):
                offer.status="withdrawn"
                offer.counter_price=None
            elif action=="counter" and offer.status=="offered":
                if new_price>=offer.unit_price:
                    return error("Propose un prix inférieur au prix actuel.")
                offer.counter_price=new_price
                offer.status="countered"
            elif action=="accept_counter" and offer.status=="countered":
                offer.unit_price=offer.counter_price
                offer.counter_price=None
                offer.status="offered"
            elif action=="select" and offer.status=="offered":
                offer.status="selected"
                item.status="closed"
                item.save(update_fields=["status","updated_at"])
                for other in Offer.objects.select_for_update().filter(request=item,status__in=["offered","countered"]).exclude(pk=offer.pk):
                    other.status="declined"
                    other.version+=1
                    other.save(update_fields=["status","version","updated_at"])
                    log(other,"declined")
            else:
                return error("Action indisponible pour cette offre.",409)
            offer.version+=1
            offer.save()
        log(offer,action)
    return JsonResponse({"offer":serialize(offer,item,True),"request":serialize_request(item,timezone.now())})
