from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    """Application user supporting both Google OAuth and local staff/admin accounts."""

    ROLE_ADMIN = "admin"
    ROLE_STAFF = "staff"
    ROLE_CHOICES = [
        (ROLE_ADMIN, "Admin"),
        (ROLE_STAFF, "Staff"),
    ]

    STATUS_PENDING = "pending"
    STATUS_ACTIVE = "active"
    STATUS_REJECTED = "rejected"
    STATUS_CHOICES = [
        (STATUS_PENDING, "Pending"),
        (STATUS_ACTIVE, "Active"),
        (STATUS_REJECTED, "Rejected"),
    ]

    full_name = models.CharField(max_length=100, blank=True)
    given_name = models.CharField(max_length=50, blank=True)
    family_name = models.CharField(max_length=50, blank=True)
    avatar_url = models.URLField(max_length=500, blank=True)
    locale = models.CharField(max_length=20, blank=True)
    email = models.EmailField(unique=True, null=True, blank=True)
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default=ROLE_STAFF)
    account_status = models.CharField(
        max_length=20, choices=STATUS_CHOICES, default=STATUS_ACTIVE
    )

    class Meta:
        db_table = "authentication_user"

    def __str__(self):
        return self.username


class GoogleAccount(models.Model):
    """Stores verified Google OAuth identity linked to a single User via stable 'sub'."""

    user = models.OneToOneField(
        User, on_delete=models.CASCADE, related_name="google_account"
    )
    google_sub = models.CharField(max_length=255, unique=True)
    email = models.EmailField()
    email_verified = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "authentication_google_account"

    def __str__(self):
        return f"{self.email} ({self.google_sub})"
