from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("accounts", "0001_initial")]
    operations = [
        migrations.AddField(model_name="user", name="role", field=models.CharField(choices=[("client", "Client"), ("merchant", "Commerçant")], default="client", max_length=12)),
        migrations.AddField(model_name="user", name="totp_secret_encrypted", field=models.TextField(blank=True, default="")),
        migrations.AddField(model_name="user", name="totp_last_counter", field=models.BigIntegerField(default=-1)),
        migrations.CreateModel(name="AuthAttempt", fields=[
            ("key", models.CharField(max_length=64, primary_key=True, serialize=False)),
            ("count", models.PositiveIntegerField(default=0)),
            ("expires_at", models.DateTimeField(db_index=True)),
        ]),
    ]
