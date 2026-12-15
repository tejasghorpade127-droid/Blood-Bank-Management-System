from rest_framework.permissions import BasePermission
from rest_framework.throttling import AnonRateThrottle


class AuthRateThrottle(AnonRateThrottle):
    scope = "auth"


class IsActiveUser(BasePermission):
    """Allows access only to authenticated users whose account_status is active."""

    message = "Your account is not active."

    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and user.is_active
            and getattr(user, "account_status", None) == "active"
        )


class IsAdminRole(BasePermission):
    """Allows access only to active users with role='admin'."""

    message = "Administrator access is required."

    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and user.is_active
            and getattr(user, "account_status", None) == "active"
            and getattr(user, "role", None) == "admin"
        )
