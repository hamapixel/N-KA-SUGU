from django.urls import path
from . import views

urlpatterns = [
    path("mine/", views.mine),
    path("<int:request_id>/", views.detail),
    path("<int:request_id>/change/", views.change),
]
