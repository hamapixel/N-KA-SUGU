from django.core.paginator import Paginator
from django.db import transaction
from django.http import JsonResponse, HttpResponse
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_GET, require_POST
from accounts.views import current_user, error, payload
from accounts.models import User
from .models import Shop, ShopAsset, ShopReview
from .validation import shop_data, validated_asset, text

EDITABLE = (Shop.Status.DRAFT, Shop.Status.REJECTED)
TRANSITIONS = {
    "approve": (Shop.Status.PENDING, Shop.Status.APPROVED),
    "reject": (Shop.Status.PENDING, Shop.Status.REJECTED),
    "suspend": (Shop.Status.APPROVED, Shop.Status.SUSPENDED),
    "resume": (Shop.Status.SUSPENDED, Shop.Status.APPROVED),
    "reopen": (Shop.Status.APPROVED, Shop.Status.DRAFT),
}


def merchant(request):
    user = current_user(request)
    return user if user and user.role == "merchant" else None


def serialize(shop, admin=False):
    data = {field: getattr(shop, field) for field in (
        "id", "name", "city", "district", "address", "categories", "hours",
        "document_type", "status", "review_note")}
    data["assets"] = list(shop.assets.values_list("kind", flat=True))
    if admin:
        data["owner_name"] = shop.owner.first_name
        data["owner_phone"] = shop.owner.username
    return data


@never_cache
@require_GET
def mine(request):
    user = merchant(request)
    if not user:
        return error("Accès commerçant requis.", 403)
    shop = Shop.objects.filter(owner=user).first()
    return JsonResponse({"shop": serialize(shop) if shop else None})


@never_cache
@require_POST
def save(request):
    user = merchant(request)
    if not user:
        return error("Accès commerçant requis.", 403)
    try:
        data = shop_data(payload(request))
    except ValueError as exc:
        return error(str(exc))
    with transaction.atomic():
        # Lock owner to serialize concurrent initial creation.
        User.objects.select_for_update().get(pk=user.pk)
        shop = Shop.objects.select_for_update().filter(owner=user).first()
        if shop and shop.status not in EDITABLE:
            return error("Cette boutique est verrouillée.", 409)
        if shop is None:
            shop = Shop(owner=user)
        for field, value in data.items():
            setattr(shop, field, value)
        shop.save()
    return JsonResponse({"shop": serialize(shop)})


@never_cache
@require_POST
def upload(request, kind):
    user = merchant(request)
    if not user:
        return error("Accès commerçant requis.", 403)
    try:
        raw, mime = validated_asset(kind, request.FILES.get("file"))
    except ValueError as exc:
        return error(str(exc))
    with transaction.atomic():
        shop = Shop.objects.select_for_update().filter(owner=user).first()
        if not shop or shop.status not in EDITABLE:
            return error("Enregistre une boutique modifiable.", 409)
        ShopAsset.objects.update_or_create(shop=shop, kind=kind, defaults={"data": raw, "content_type": mime})
    return JsonResponse({"shop": serialize(shop)})


@never_cache
@require_POST
def submit(request):
    user = merchant(request)
    if not user:
        return error("Accès commerçant requis.", 403)
    with transaction.atomic():
        shop = Shop.objects.select_for_update().filter(owner=user).first()
        if not shop or shop.status not in EDITABLE:
            return error("Cette boutique ne peut pas être soumise.", 409)
        if not shop.document_type or not shop.assets.filter(kind="document").exists():
            return error("Ajoute le document administratif avant de soumettre.")
        shop.status = Shop.Status.PENDING
        shop.review_note = ""
        shop.save(update_fields=["status", "review_note", "updated_at"])
    return JsonResponse({"shop": serialize(shop)})


@never_cache
@require_GET
def asset(request, shop_id, kind):
    admin = current_user(request, admin=True)
    owner = merchant(request)
    if not admin and not owner:
        return error("Accès refusé.", 403)
    query = ShopAsset.objects.filter(shop_id=shop_id, kind=kind)
    if not admin:
        query = query.filter(shop__owner=owner)
    item = query.first()
    if not item:
        return error("Fichier introuvable.", 404)
    response = HttpResponse(bytes(item.data), content_type=item.content_type)
    extension = "pdf" if kind == "document" else "jpg"
    response["Content-Disposition"] = f'attachment; filename="boutique-{shop_id}-{kind}.{extension}"' if kind == "document" else "inline"
    response["X-Content-Type-Options"] = "nosniff"
    response["Content-Security-Policy"] = "default-src 'none'; sandbox"
    return response


@never_cache
@require_GET
def admin_list(request):
    if not current_user(request, admin=True):
        return error("Accès Superadmin requis.", 403)
    query = Shop.objects.select_related("owner").defer("owner__totp_secret_encrypted", "owner__password").order_by("-updated_at", "-id")
    status = request.GET.get("status", "")
    if status in Shop.Status.values:
        query = query.filter(status=status)
    page = Paginator(query, 12).get_page(request.GET.get("page", 1))
    return JsonResponse({"shops": [serialize(shop, admin=True) for shop in page], "page": page.number, "pages": page.paginator.num_pages, "total": page.paginator.count})


@never_cache
@require_POST
def review(request, shop_id):
    admin = current_user(request, admin=True)
    if not admin:
        return error("Accès Superadmin requis.", 403)
    try:
        data = payload(request)
        action = data.get("action")
        if not isinstance(action, str) or action not in TRANSITIONS:
            raise ValueError("Action invalide.")
        note = text(data.get("note", ""), 300, action in ("reject", "suspend", "reopen"))
    except ValueError as exc:
        return error(str(exc))
    old, new = TRANSITIONS[action]
    with transaction.atomic():
        shop = Shop.objects.select_for_update().filter(pk=shop_id).first()
        if not shop:
            return error("Boutique introuvable.", 404)
        if shop.status != old:
            return error("Statut modifié. Actualise la liste.", 409)
        if new == Shop.Status.APPROVED and (not shop.document_type or not shop.assets.filter(kind="document").exists()):
            return error("Document administratif manquant.", 409)
        shop.status = new
        shop.review_note = note
        shop.save(update_fields=["status", "review_note", "updated_at"])
        ShopReview.objects.create(shop=shop, reviewer=admin, old_status=old, new_status=new, note=note)
    return JsonResponse({"shop": serialize(shop, admin=True)})
