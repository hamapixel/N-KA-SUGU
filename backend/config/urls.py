from django.urls import include, path

urlpatterns = [
    path("api/v1/health/", include("core.urls")),
    path("api/v1/auth/", include("accounts.urls")),
    path("api/v1/merchants/", include("merchants.urls")),
    path("api/v1/requests/", include("market_requests.urls")),
    path("api/v1/offers/", include("offers.urls")),
]
