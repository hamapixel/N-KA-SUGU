import django.db.models.deletion
import market_requests.models
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):
    initial = True
    dependencies = [migrations.swappable_dependency(settings.AUTH_USER_MODEL), ("accounts", "0002_authentication")]
    operations = [
        migrations.CreateModel(
            name="ProductRequest",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("title", models.CharField(max_length=160)),
                ("category", models.CharField(max_length=20)),
                ("description", models.CharField(blank=True, max_length=600)),
                ("quantity", models.PositiveIntegerField(default=1)),
                ("unit", models.CharField(default="piece", max_length=12)),
                ("city", models.CharField(max_length=80)),
                ("district", models.CharField(blank=True, max_length=80)),
                ("status", models.CharField(choices=[("open", "Ouverte"), ("closed", "Terminée"), ("cancelled", "Annulée")], default="open", max_length=12)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("expires_at", models.DateTimeField(default=market_requests.models.default_expiration)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("owner", models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name="product_requests", to=settings.AUTH_USER_MODEL)),
            ],
            options={
                "indexes": [models.Index(fields=["owner", "-created_at"], name="req_owner_created_idx"), models.Index(fields=["status", "category", "expires_at"], name="req_matching_idx")],
                "constraints": [models.CheckConstraint(condition=models.Q(quantity__gte=1, quantity__lte=1000000), name="req_quantity_range")],
            },
        ),
    ]
