from django.urls import path
from . import views

urlpatterns = [
    path("csrf/", views.csrf),
    path("register/", views.register),
    path("login/", views.login_view),
    path("logout/", views.logout_view),
    path("me/", views.me),
    path("profile/", views.update_profile),
    path("password/", views.change_password),
    path("admin/login/", views.admin_login),
    path("admin/me/", views.admin_me),
]
