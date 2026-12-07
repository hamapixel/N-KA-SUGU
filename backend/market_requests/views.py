from django.core.paginator import Paginator
from django.db import transaction
from django.db.models import Q
from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_GET, require_POST
from accounts.views import current_user, error, payload
from accounts.limits import consume
from accounts.models import User
from merchants.models import Shop
from merchants.validation import CATEGORIES
from .models import ProductRequest
from .validation import request_data


def client_user(request):
    user = current_user(request)
    return user if user and user.role == User.Role.CLIENT else None


def merchant_shop(request):
    user = current_user(request)
    if not user or user.role != User.Role.MERCHANT:
        return None
    return Shop.objects.filter(owner=user, status=Shop.Status.APPROVED).first()


def serialize(item, now):
    status = "expired" if item.status == ProductRequest.Status.OPEN and item.expires_at <= now else item.status
    return {
        "id": item.pk, "title": item.title, "category": item.category,
        "description": item.description, "quantity": item.quantity, "unit": item.unit,
        "city": item.city, "district": item.district, "status": status,
        "created_at": item.created_at.isoformat(), "expires_at": item.expires_at.isoformat(),
    }


def filters(query, request, now, allow_history=False):
    keyword = request.GET.get("q", "").strip()[:160]
    category = request.GET.get("category", "")
    city = request.GET.get("city", "").strip()[:80]
    if keyword:
        query = query.filter(Q(title__icontains=keyword) | Q(description__icontains=keyword))
    if category:
        if category not in CATEGORIES:
            return query.none()
        query = query.filter(category=category)
    if city:
        query = query.filter(city__iexact=city)
    if allow_history:
        status = request.GET.get("status", "")
        if status == "open":
            query = query.filter(status="open", expires_at__gt=now)
        elif status == "expired":
            query = query.filter(status="open", expires_at__lte=now)
        elif status in ("closed", "cancelled"):
            query = query.filter(status=status)
    return query


def listing(query, request, now):
    page = Paginator(query.order_by("-created_at", "-id"), 12).get_page(request.GET.get("page", 1))
    return JsonResponse({"requests": [serialize(item, now) for item in page],
                         "page": page.number, "pages": page.paginator.num_pages,
                         "total": page.paginator.count})


@never_cache
@require_GET
def mine(request):
    user = client_user(request)
    if not user:
        return error("Accès client requis.", 403)
    now = timezone.now()
    query = filters(ProductRequest.objects.filter(owner=user), request, now, allow_history=True)
    return listing(query, request, now)


@never_cache
@require_POST
def create(request):
    user = client_user(request)
    if not user:
        return error("Accès client requis.", 403)
    try:
        data = request_data(payload(request))
    except ValueError as exc:
        return error(str(exc))
    if not consume("request-create", str(user.pk), 20):
        return error("Trop de demandes. Réessaie dans 15 minutes.", 429)
    with transaction.atomic():
        User.objects.select_for_update().get(pk=user.pk)
        now = timezone.now()
        active = ProductRequest.objects.filter(owner=user, status="open", expires_at__gt=now)
        if active.count() >= 30:
            return error("Tu as déjà 30 demandes ouvertes. Termine une demande avant de continuer.", 409)
        if active.filter(title__iexact=data["title"], category=data["category"],
                         city__iexact=data["city"], district__iexact=data["district"],
                         quantity=data["quantity"], unit=data["unit"], description=data["description"]).exists():
            return error("Une demande identique est déjà ouverte.", 409)
        item = ProductRequest.objects.create(owner=user, **data)
    return JsonResponse({"request": serialize(item, now)}, status=201)


@never_cache
@require_POST
def finish(request, request_id):
    user = client_user(request)
    if not user:
        return error("Accès client requis.", 403)
    try:
        action = payload(request).get("action")
    except ValueError as exc:
        return error(str(exc))
    if action not in ("close", "cancel"):
        return error("Action invalide.")
    with transaction.atomic():
        now = timezone.now()
        item = ProductRequest.objects.select_for_update().filter(pk=request_id, owner=user).first()
        if item is None:
            return error("Demande introuvable.", 404)
        if item.status != "open" or item.expires_at <= now:
            return error("Cette demande n'est plus ouverte.", 409)
        item.status = "closed" if action == "close" else "cancelled"
        item.save(update_fields=["status", "updated_at"])
    return JsonResponse({"request": serialize(item, now)})


@never_cache
@require_GET
def inbox(request):
    user = current_user(request)
    if not user or user.role != User.Role.MERCHANT:
        return error("Accès commerçant requis.", 403)
    shop = merchant_shop(request)
    if shop is None:
        return error("Ta boutique doit être approuvée pour recevoir les demandes.", 403)
    now = timezone.now()
    query = ProductRequest.objects.filter(
        status="open", expires_at__gt=now, category__in=shop.categories,
        owner__is_active=True, owner__role=User.Role.CLIENT,
        owner__is_staff=False, owner__is_superuser=False,
    )
    return listing(filters(query, request, now), request, now)
