from unittest.mock import patch

from django.conf import settings
from django.test import override_settings
from rest_framework import status
from rest_framework.test import APITestCase

from .models import GoogleAccount, User

TEST_GOOGLE_CLIENT_ID = "test-google-client-id.apps.googleusercontent.com"


def _mock_google_payload(**overrides):
    payload = {
        "iss": "https://accounts.google.com",
        "aud": TEST_GOOGLE_CLIENT_ID,
        "sub": "google-sub-123456789",
        "email": "nurse.anita@example.com",
        "email_verified": True,
        "name": "Anita Sharma",
        "given_name": "Anita",
        "family_name": "Sharma",
        "picture": "https://example.com/avatar.png",
        "locale": "en",
    }
    payload.update(overrides)
    return payload


@override_settings(GOOGLE_CLIENT_ID=TEST_GOOGLE_CLIENT_ID)
class GoogleOAuthAndJWTTests(APITestCase):
    def setUp(self):
        self.google_url = "/api/auth/google/"
        self.refresh_url = "/api/auth/token/refresh/"
        self.verify_url = "/api/auth/token/verify/"
        self.logout_url = "/api/auth/logout/"
        self.me_url = "/api/auth/me/"

    @patch("authentication.google_oauth.google_id_token.verify_oauth2_token")
    def test_valid_google_login_creates_user_and_issues_jwt(self, mock_verify):
        mock_verify.return_value = _mock_google_payload()

        response = self.client.post(
            self.google_url, {"credential": "valid-google-id-token"}, format="json"
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("access", response.data)
        self.assertEqual(response.data["user"]["email"], "nurse.anita@example.com")
        self.assertEqual(response.data["user"]["authProvider"], "google")
        self.assertEqual(response.data["user"]["role"], "staff")
        self.assertIn(settings.JWT_REFRESH_COOKIE_NAME, response.cookies)
        self.assertTrue(response.cookies[settings.JWT_REFRESH_COOKIE_NAME]["httponly"])

        self.assertEqual(User.objects.count(), 1)
        self.assertEqual(GoogleAccount.objects.count(), 1)
        ga = GoogleAccount.objects.get()
        self.assertEqual(ga.google_sub, "google-sub-123456789")

    @patch("authentication.google_oauth.google_id_token.verify_oauth2_token")
    def test_existing_google_account_reuses_user_without_duplication(self, mock_verify):
        mock_verify.return_value = _mock_google_payload()
        self.client.post(self.google_url, {"credential": "token-1"}, format="json")

        mock_verify.return_value = _mock_google_payload(name="Anita Sharma Updated")
        response = self.client.post(self.google_url, {"credential": "token-2"}, format="json")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(User.objects.count(), 1)
        self.assertEqual(GoogleAccount.objects.count(), 1)
        self.assertEqual(response.data["user"]["fullName"], "Anita Sharma Updated")

    @patch("authentication.google_oauth.google_id_token.verify_oauth2_token")
    def test_invalid_or_expired_google_token_rejected(self, mock_verify):
        mock_verify.side_effect = ValueError("Token expired")
        response = self.client.post(
            self.google_url, {"credential": "expired-token"}, format="json"
        )
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    @patch("authentication.google_oauth.google_id_token.verify_oauth2_token")
    def test_wrong_audience_rejected(self, mock_verify):
        mock_verify.return_value = _mock_google_payload(aud="wrong-client-id")
        response = self.client.post(
            self.google_url, {"credential": "wrong-aud-token"}, format="json"
        )
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    @patch("authentication.google_oauth.google_id_token.verify_oauth2_token")
    def test_unverified_email_rejected(self, mock_verify):
        mock_verify.return_value = _mock_google_payload(email_verified=False)
        response = self.client.post(
            self.google_url, {"credential": "unverified-email-token"}, format="json"
        )
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(User.objects.count(), 0)

    @patch("authentication.google_oauth.google_id_token.verify_oauth2_token")
    def test_existing_unlinked_email_account_not_auto_linked(self, mock_verify):
        User.objects.create_user(
            username="existing_staff",
            email="nurse.anita@example.com",
            password="StrongPassword123!",
            role="staff",
            account_status="active",
        )
        mock_verify.return_value = _mock_google_payload()

        response = self.client.post(
            self.google_url, {"credential": "valid-token"}, format="json"
        )
        self.assertEqual(response.status_code, status.HTTP_409_CONFLICT)
        self.assertEqual(GoogleAccount.objects.count(), 0)

    @patch("authentication.google_oauth.google_id_token.verify_oauth2_token")
    def test_jwt_access_refresh_verify_and_logout_blacklist(self, mock_verify):
        mock_verify.return_value = _mock_google_payload()
        login_res = self.client.post(
            self.google_url, {"credential": "valid-token"}, format="json"
        )
        access_token = login_res.data["access"]
        old_refresh = login_res.cookies[settings.JWT_REFRESH_COOKIE_NAME].value

        # Unauthenticated /me/ fails
        unauth_res = self.client.get(self.me_url)
        self.assertEqual(unauth_res.status_code, status.HTTP_401_UNAUTHORIZED)

        # Verify access token
        verify_res = self.client.post(
            self.verify_url, {"token": access_token}, format="json"
        )
        self.assertEqual(verify_res.status_code, status.HTTP_200_OK)

        # Authenticated /me/ succeeds
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access_token}")
        me_res = self.client.get(self.me_url)
        self.assertEqual(me_res.status_code, status.HTTP_200_OK)
        self.assertEqual(me_res.data["user"]["email"], "nurse.anita@example.com")

        # Refresh rotates token via cookie
        self.client.credentials()
        refresh_res = self.client.post(self.refresh_url, {}, format="json")
        self.assertEqual(refresh_res.status_code, status.HTTP_200_OK)
        self.assertIn("access", refresh_res.data)
        new_refresh = refresh_res.cookies[settings.JWT_REFRESH_COOKIE_NAME].value
        self.assertNotEqual(old_refresh, new_refresh)

        # Old refresh token is blacklisted
        reused_res = self.client.post(
            self.refresh_url, {"refresh": old_refresh}, format="json"
        )
        self.assertEqual(reused_res.status_code, status.HTTP_401_UNAUTHORIZED)

        # Logout blacklists current refresh token
        logout_res = self.client.post(self.logout_url, {}, format="json")
        self.assertEqual(logout_res.status_code, status.HTTP_200_OK)

        # Refresh after logout fails
        after_logout_res = self.client.post(
            self.refresh_url, {"refresh": new_refresh}, format="json"
        )
        self.assertEqual(after_logout_res.status_code, status.HTTP_401_UNAUTHORIZED)
