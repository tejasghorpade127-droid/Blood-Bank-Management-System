import re
from rest_framework import serializers
from .models import User


class GoogleAuthSerializer(serializers.Serializer):
    credential = serializers.CharField(required=False, allow_blank=False)
    id_token = serializers.CharField(required=False, allow_blank=False)

    def validate(self, attrs):
        token = attrs.get("credential") or attrs.get("id_token")
        if not token or not token.strip():
            raise serializers.ValidationError(
                {"credential": "Google ID token (credential) is required."}
            )
        attrs["token"] = token.strip()
        return attrs


class UserProfileSerializer(serializers.ModelSerializer):
    fullName = serializers.CharField(source="full_name")
    givenName = serializers.CharField(source="given_name")
    familyName = serializers.CharField(source="family_name")
    avatarUrl = serializers.CharField(source="avatar_url")
    accountStatus = serializers.CharField(source="account_status")
    authProvider = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = (
            "id",
            "username",
            "email",
            "fullName",
            "givenName",
            "familyName",
            "avatarUrl",
            "locale",
            "role",
            "accountStatus",
            "authProvider",
        )

    def get_authProvider(self, obj):
        return "google" if hasattr(obj, "google_account") else "local"


class LoginSerializer(serializers.Serializer):
    username = serializers.CharField(required=True, allow_blank=False, max_length=150)
    password = serializers.CharField(
        required=True, allow_blank=False, write_only=True, max_length=128
    )


class RegisterSerializer(serializers.Serializer):
    fullName = serializers.CharField(required=False, min_length=2, max_length=100)
    full_name = serializers.CharField(required=False, min_length=2, max_length=100)
    username = serializers.CharField(required=True, min_length=3, max_length=32)
    password = serializers.CharField(
        required=True, min_length=8, max_length=128, write_only=True
    )
    email = serializers.EmailField(required=False, allow_blank=True)

    def validate_username(self, value):
        cleaned = value.strip()
        if not re.match(r"^[A-Za-z0-9_-]{3,32}$", cleaned):
            raise serializers.ValidationError(
                "Username must be 3 to 32 letters, numbers, underscores, or hyphens."
            )
        return cleaned

    def validate(self, attrs):
        full_name = (attrs.get("fullName") or attrs.get("full_name") or "").strip()
        if len(full_name) < 2 or len(full_name) > 100:
            raise serializers.ValidationError(
                {"fullName": "Enter your name (2 to 100 characters)."}
            )
        attrs["resolved_full_name"] = full_name
        return attrs


class StaffStatusSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=["active", "rejected"])
