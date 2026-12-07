from django.core.management.base import BaseCommand
from django.utils import timezone
from accounts.models import AuthAttempt


class Command(BaseCommand):
    help = "Remove expired authentication rate-limit records."

    def handle(self, *args, **options):
        count, _ = AuthAttempt.objects.filter(expires_at__lt=timezone.now()).delete()
        self.stdout.write(str(count))
