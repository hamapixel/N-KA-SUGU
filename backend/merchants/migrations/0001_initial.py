import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):
    initial = True
    dependencies = [migrations.swappable_dependency(settings.AUTH_USER_MODEL), ("accounts", "0002_authentication")]
    operations = [
        migrations.CreateModel(name="Shop", fields=[
            ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
            ("name", models.CharField(max_length=100)),
            ("city", models.CharField(max_length=80)),
            ("district", models.CharField(max_length=80)),
            ("address", models.CharField(blank=True, max_length=200)),
            ("categories", models.JSONField(default=list)),
            ("hours", models.CharField(blank=True, max_length=160)),
            ("document_type", models.CharField(blank=True, max_length=10)),
            ("status", models.CharField(choices=[("draft", "Brouillon"), ("pending", "En vérification"), ("approved", "Approuvée"), ("rejected", "À corriger"), ("suspended", "Suspendue")], db_index=True, default="draft", max_length=12)),
            ("review_note", models.CharField(blank=True, max_length=300)),
            ("created_at", models.DateTimeField(auto_now_add=True)),
            ("updated_at", models.DateTimeField(auto_now=True)),
            ("owner", models.OneToOneField(on_delete=django.db.models.deletion.PROTECT, related_name="shop", to=settings.AUTH_USER_MODEL)),
        ]),
        migrations.CreateModel(name="ShopAsset", fields=[
            ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
            ("kind", models.CharField(max_length=10)),
            ("data", models.BinaryField()),
            ("content_type", models.CharField(max_length=30)),
            ("shop", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="assets", to="merchants.shop")),
        ], options={"constraints": [models.UniqueConstraint(fields=("shop", "kind"), name="unique_shop_asset_kind")]}),
        migrations.CreateModel(name="ShopReview", fields=[
            ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
            ("old_status", models.CharField(max_length=12)),
            ("new_status", models.CharField(max_length=12)),
            ("note", models.CharField(blank=True, max_length=300)),
            ("created_at", models.DateTimeField(auto_now_add=True)),
            ("reviewer", models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, to=settings.AUTH_USER_MODEL)),
            ("shop", models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name="reviews", to="merchants.shop")),
        ]),
    ]
