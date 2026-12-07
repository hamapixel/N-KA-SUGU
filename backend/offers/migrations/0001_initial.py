import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):
    initial = True
    dependencies = [("market_requests", "0001_initial"), ("merchants", "0001_initial")]
    operations = [
        migrations.CreateModel(name="Offer", fields=[
            ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
            ("unit_price", models.PositiveBigIntegerField()),
            ("counter_price", models.PositiveBigIntegerField(blank=True, null=True)),
            ("availability", models.CharField(default="available", max_length=12)),
            ("note", models.CharField(blank=True, max_length=300)),
            ("status", models.CharField(choices=[("offered","Proposée"),("countered","Contre-proposition"),("selected","Retenue"),("withdrawn","Retirée"),("declined","Non retenue")], default="offered", max_length=12)),
            ("version", models.PositiveIntegerField(default=1)),
            ("updated_at", models.DateTimeField(auto_now=True)),
            ("request", models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name="offers", to="market_requests.productrequest")),
            ("shop", models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name="offers", to="merchants.shop")),
        ], options={"constraints":[
            models.UniqueConstraint(fields=("request","shop"),name="one_offer_per_shop"),
            models.UniqueConstraint(fields=("request",),condition=models.Q(status="selected"),name="one_selected_offer"),
            models.CheckConstraint(condition=models.Q(unit_price__gte=1,unit_price__lte=1000000000),name="offer_price_range"),
            models.CheckConstraint(condition=models.Q(counter_price__isnull=True)|models.Q(counter_price__gte=1,counter_price__lte=1000000000),name="counter_price_range"),
        ]}),
        migrations.CreateModel(name="OfferEvent", fields=[
            ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
            ("action", models.CharField(max_length=24)),
            ("unit_price", models.PositiveBigIntegerField()),
            ("counter_price", models.PositiveBigIntegerField(null=True)),
            ("created_at", models.DateTimeField(auto_now_add=True)),
            ("offer", models.ForeignKey(on_delete=django.db.models.deletion.PROTECT,related_name="events",to="offers.offer")),
        ]),
    ]
