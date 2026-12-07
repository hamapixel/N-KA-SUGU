from django.contrib.auth.models import AbstractUser

class User(AbstractUser):
    """Custom user foundation; phone identity and roles arrive in P02."""
