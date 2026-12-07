from django.urls import path
from . import views

urlpatterns = [
    path("mine/", views.mine),
    path("create/", views.create),
    path("<int:request_id>/finish/", views.finish),
    path("inbox/", views.inbox),
]
