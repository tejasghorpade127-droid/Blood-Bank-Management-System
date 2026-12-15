from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin

from .models import GoogleAccount, User


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = ("username", "email", "full_name", "role", "account_status", "is_active")
    list_filter = ("role", "account_status", "is_active")
    fieldsets = BaseUserAdmin.fieldsets + (
        (
            "LifeLine Profile",
            {"fields": ("full_name", "given_name", "family_name", "avatar_url", "locale", "role", "account_status")},
        ),
    )


@admin.register(GoogleAccount)
class GoogleAccountAdmin(admin.ModelAdmin):
    list_display = ("email", "google_sub", "email_verified", "user", "created_at")
    search_fields = ("email", "google_sub", "user__username")
