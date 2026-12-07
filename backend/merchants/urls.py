from django.urls import path
from . import views

urlpatterns = [
    path("mine/", views.mine),
    path("save/", views.save),
    path("submit/", views.submit),
    path("upload/<str:kind>/", views.upload),
    path("assets/<int:shop_id>/<str:kind>/", views.asset),
    path("admin/", views.admin_list),
    path("admin/<int:shop_id>/review/", views.review),
]
