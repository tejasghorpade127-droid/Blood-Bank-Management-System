import re
import secrets
from django.conf import settings
from django.contrib.auth import authenticate
from django.db import IntegrityError, transaction
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError
from rest_framework_simplejwt.serializers import TokenRefreshSerializer
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenVerifyView

from .google_oauth import (
    GoogleAuthConfigError,
    GoogleTokenVerificationError,
    verify_google_id_token,
)
from .models import GoogleAccount, User
from .permissions import AuthRateThrottle, IsActiveUser, IsAdminRole
from .serializers import (
    GoogleAuthSerializer,
    LoginSerializer,
    RegisterSerializer,
    StaffStatusSerializer,
    UserProfileSerializer,
)


def _issue_tokens(user: User) -> tuple[str, str]:
    refresh = RefreshToken.for_user(user)
    refresh["username"] = user.username
    refresh["role"] = user.role
    return str(refresh.access_token), str(refresh)


def _set_refresh_cookie(response: Response, refresh_token: str) -> None:
    max_age = int(settings.SIMPLE_JWT["REFRESH_TOKEN_LIFETIME"].total_seconds())
    response.set_cookie(
        key=settings.JWT_REFRESH_COOKIE_NAME,
        value=refresh_token,
        max_age=max_age,
        httponly=settings.JWT_REFRESH_COOKIE_HTTP_ONLY,
        secure=settings.JWT_REFRESH_COOKIE_SECURE,
        samesite=settings.JWT_REFRESH_COOKIE_SAMESITE,
        path=settings.JWT_REFRESH_COOKIE_PATH,
    )


def _clear_refresh_cookie(response: Response) -> None:
    response.delete_cookie(
        key=settings.JWT_REFRESH_COOKIE_NAME,
        path=settings.JWT_REFRESH_COOKIE_PATH,
        samesite=settings.JWT_REFRESH_COOKIE_SAMESITE,
    )


def _generate_unique_username(email: str) -> str:
    local_part = email.split("@", 1)[0]
    base = re.sub(r"[^A-Za-z0-9_-]", "_", local_part)[:24] or "user"
    if len(base) < 3:
        base = f"{base}_u"
    candidate = base
    while User.objects.filter(username=candidate).exists():
        candidate = f"{base[:20]}_{secrets.token_hex(3)}"
    return candidate


class GoogleLoginView(APIView):
    """POST /api/auth/google/ - Verify Google ID token and issue application JWTs."""

    permission_classes = [AllowAny]
    throttle_classes = [AuthRateThrottle]

    def post(self, request):
        serializer = GoogleAuthSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(
                {"error": "Missing or invalid Google credential.", "details": serializer.errors},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            claims = verify_google_id_token(serializer.validated_data["token"])
        except GoogleAuthConfigError as exc:
            return Response({"error": str(exc)}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
        except GoogleTokenVerificationError as exc:
            return Response({"error": str(exc)}, status=status.HTTP_401_UNAUTHORIZED)

        with transaction.atomic():
            google_account = (
                GoogleAccount.objects.select_related("user")
                .filter(google_sub=claims["sub"])
                .first()
            )
            if google_account:
                user = google_account.user
                if not user.is_active or user.account_status != User.STATUS_ACTIVE:
                    return Response(
                        {"error": "This account is not active. Contact an administrator."},
                        status=status.HTTP_403_FORBIDDEN,
                    )
                user.full_name = claims["name"] or user.full_name
                user.given_name = claims["given_name"] or user.given_name
                user.family_name = claims["family_name"] or user.family_name
                user.avatar_url = claims["picture"] or user.avatar_url
                user.locale = claims["locale"] or user.locale
                if claims["email"] and user.email != claims["email"]:
                    if not User.objects.filter(email__iexact=claims["email"]).exclude(pk=user.pk).exists():
                        user.email = claims["email"]
                        google_account.email = claims["email"]
                google_account.email_verified = claims["email_verified"]
                user.save()
                google_account.save()
            else:
                # Never auto-link an existing unlinked email account to prevent pre-hijacking
                existing_email_user = User.objects.filter(email__iexact=claims["email"]).first()
                if existing_email_user:
                    return Response(
                        {
                            "error": (
                                "An account with this email already exists. "
                                "Sign in with your existing credentials or contact an administrator."
                            )
                        },
                        status=status.HTTP_409_CONFLICT,
                    )

                username = _generate_unique_username(claims["email"])
                user = User(
                    username=username,
                    email=claims["email"],
                    full_name=claims["name"] or username,
                    given_name=claims["given_name"],
                    family_name=claims["family_name"],
                    first_name=claims["given_name"][:150],
                    last_name=claims["family_name"][:150],
                    avatar_url=claims["picture"],
                    locale=claims["locale"],
                    role=User.ROLE_STAFF,
                    account_status=User.STATUS_ACTIVE,
                    is_active=True,
                )
                user.set_unusable_password()
                user.save()
                GoogleAccount.objects.create(
                    user=user,
                    google_sub=claims["sub"],
                    email=claims["email"],
                    email_verified=claims["email_verified"],
                )

        access_token, refresh_token = _issue_tokens(user)
        response = Response(
            {
                "access": access_token,
                "user": UserProfileSerializer(user).data,
            },
            status=status.HTTP_200_OK,
        )
        _set_refresh_cookie(response, refresh_token)
        return response


class LoginView(APIView):
    """POST /api/auth/login/ - Local username/password authentication issuing JWTs."""

    permission_classes = [AllowAny]
    throttle_classes = [AuthRateThrottle]

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(
                {"error": "Username and password are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        username = serializer.validated_data["username"].strip()
        password = serializer.validated_data["password"]
        user = authenticate(request, username=username, password=password)

        if user is None:
            return Response(
                {"error": "Username or password is incorrect."},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        if user.account_status == User.STATUS_PENDING:
            return Response(
                {"error": "Your account is waiting for administrator approval."},
                status=status.HTTP_403_FORBIDDEN,
            )
        if not user.is_active or user.account_status != User.STATUS_ACTIVE:
            return Response(
                {"error": "This account is not active. Contact an administrator."},
                status=status.HTTP_403_FORBIDDEN,
            )

        access_token, refresh_token = _issue_tokens(user)
        response = Response(
            {
                "access": access_token,
                "user": UserProfileSerializer(user).data,
            },
            status=status.HTTP_200_OK,
        )
        _set_refresh_cookie(response, refresh_token)
        return response


class RegisterView(APIView):
    """POST /api/auth/register/ - Request staff access (pending admin approval)."""

    permission_classes = [AllowAny]
    throttle_classes = [AuthRateThrottle]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        if not serializer.is_valid():
            first_error = next(iter(serializer.errors.values()))[0]
            return Response({"error": str(first_error)}, status=status.HTTP_400_BAD_REQUEST)

        username = serializer.validated_data["username"]
        email = (serializer.validated_data.get("email") or "").strip().lower() or None

        if User.objects.filter(username=username).exists():
            return Response(
                {"error": "That username is already registered."},
                status=status.HTTP_409_CONFLICT,
            )
        if email and User.objects.filter(email__iexact=email).exists():
            return Response(
                {"error": "That email address is already registered."},
                status=status.HTTP_409_CONFLICT,
            )

        try:
            User.objects.create_user(
                username=username,
                email=email,
                password=serializer.validated_data["password"],
                full_name=serializer.validated_data["resolved_full_name"],
                role=User.ROLE_STAFF,
                account_status=User.STATUS_PENDING,
                is_active=True,
            )
        except IntegrityError:
            return Response(
                {"error": "That username or email is already registered."},
                status=status.HTTP_409_CONFLICT,
            )

        return Response(
            {
                "message": (
                    "Account request submitted. An administrator must approve it "
                    "before you can sign in."
                )
            },
            status=status.HTTP_201_CREATED,
        )


class CookieTokenRefreshView(APIView):
    """POST /api/auth/token/refresh/ - Rotate refresh token from HttpOnly cookie or body."""

    permission_classes = [AllowAny]
    throttle_classes = [AuthRateThrottle]

    def post(self, request):
        raw_refresh = (
            request.data.get("refresh")
            or request.COOKIES.get(settings.JWT_REFRESH_COOKIE_NAME)
        )
        if not raw_refresh:
            return Response(
                {"error": "Refresh token is required."},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        serializer = TokenRefreshSerializer(data={"refresh": raw_refresh})
        try:
            serializer.is_valid(raise_exception=True)
        except TokenError as exc:
            response = Response(
                {"error": "Refresh token is invalid or expired."},
                status=status.HTTP_401_UNAUTHORIZED,
            )
            _clear_refresh_cookie(response)
            raise InvalidToken(exc.args[0]) from exc

        data = serializer.validated_data
        response = Response({"access": data["access"]}, status=status.HTTP_200_OK)
        if "refresh" in data:
            _set_refresh_cookie(response, data["refresh"])
        return response


class TokenVerifyApiView(TokenVerifyView):
    """POST /api/auth/token/verify/ - Verify an application JWT."""

    permission_classes = [AllowAny]


class LogoutView(APIView):
    """POST /api/auth/logout/ - Blacklist refresh token and clear HttpOnly cookie."""

    permission_classes = [AllowAny]

    def post(self, request):
        raw_refresh = (
            request.data.get("refresh")
            or request.COOKIES.get(settings.JWT_REFRESH_COOKIE_NAME)
        )
        if raw_refresh:
            try:
                token = RefreshToken(raw_refresh)
                token.blacklist()
            except TokenError:
                pass

        response = Response({"message": "Signed out."}, status=status.HTTP_200_OK)
        _clear_refresh_cookie(response)
        return response


class MeView(APIView):
    """GET /api/auth/me/ - Return the authenticated user's profile."""

    permission_classes = [IsAuthenticated, IsActiveUser]

    def get(self, request):
        return Response({"user": UserProfileSerializer(request.user).data})


class PendingStaffListView(APIView):
    """GET /api/staff/pending/ - List pending staff access requests (admin only)."""

    permission_classes = [IsAuthenticated, IsAdminRole]

    def get(self, request):
        pending = User.objects.filter(
            role=User.ROLE_STAFF, account_status=User.STATUS_PENDING
        ).order_by("date_joined")
        data = [
            {
                "id": u.id,
                "fullName": u.full_name or u.username,
                "username": u.username,
                "createdAt": u.date_joined.isoformat(),
            }
            for u in pending
        ]
        return Response({"staff": data})


class StaffStatusUpdateView(APIView):
    """PATCH /api/staff/<id>/status/ - Approve or reject a pending staff user (admin only)."""

    permission_classes = [IsAuthenticated, IsAdminRole]

    def patch(self, request, user_id: int):
        serializer = StaffStatusSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(
                {"error": "Invalid account approval request."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        target = User.objects.filter(
            pk=user_id, role=User.ROLE_STAFF, account_status=User.STATUS_PENDING
        ).first()
        if not target:
            return Response(
                {"error": "Pending staff account not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        new_status = serializer.validated_data["status"]
        target.account_status = new_status
        target.save(update_fields=["account_status"])
        msg = (
            "Staff account approved."
            if new_status == User.STATUS_ACTIVE
            else "Staff account rejected."
        )
        return Response({"message": msg})
