from django.urls import path

from .views import (
    CookieTokenRefreshView,
    GoogleLoginView,
    LoginView,
    LogoutView,
    MeView,
    RegisterView,
    TokenVerifyApiView,
)

urlpatterns = [
    path("google/", GoogleLoginView.as_view(), name="auth-google"),
    path("login/", LoginView.as_view(), name="auth-login"),
    path("register/", RegisterView.as_view(), name="auth-register"),
    path("logout/", LogoutView.as_view(), name="auth-logout"),
    path("me/", MeView.as_view(), name="auth-me"),
    path("token/refresh/", CookieTokenRefreshView.as_view(), name="token-refresh"),
    path("token/verify/", TokenVerifyApiView.as_view(), name="token-verify"),
]
