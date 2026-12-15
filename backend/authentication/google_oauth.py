from django.conf import settings
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token as google_id_token


class GoogleAuthConfigError(Exception):
    """Raised when Google OAuth is not configured on the server."""


class GoogleTokenVerificationError(Exception):
    """Raised when a Google ID token fails signature, issuer, audience, or email checks."""


VALID_ISSUERS = ("accounts.google.com", "https://accounts.google.com")


def verify_google_id_token(credential: str) -> dict:
    """Verify a Google Identity Services ID token server-side and return normalized claims."""
    client_id = getattr(settings, "GOOGLE_CLIENT_ID", "").strip()
    if not client_id or client_id.startswith("CHANGE_ME"):
        raise GoogleAuthConfigError(
            "Google OAuth is not configured on the server. Set GOOGLE_CLIENT_ID in .env."
        )

    if not credential or not isinstance(credential, str):
        raise GoogleTokenVerificationError("Missing Google ID token.")

    try:
        payload = google_id_token.verify_oauth2_token(
            credential,
            google_requests.Request(),
            client_id,
        )
    except ValueError as exc:
        raise GoogleTokenVerificationError("Invalid or expired Google ID token.") from exc

    issuer = payload.get("iss")
    if issuer not in VALID_ISSUERS:
        raise GoogleTokenVerificationError("Invalid Google token issuer.")

    audience = payload.get("aud")
    if audience != client_id:
        raise GoogleTokenVerificationError("Google token audience mismatch.")

    sub = (payload.get("sub") or "").strip()
    if not sub:
        raise GoogleTokenVerificationError("Google token missing subject identifier.")

    email = (payload.get("email") or "").strip().lower()
    email_verified = bool(payload.get("email_verified", False))
    if not email or not email_verified:
        raise GoogleTokenVerificationError(
            "Google account email must be present and verified."
        )

    return {
        "sub": sub,
        "email": email,
        "email_verified": email_verified,
        "name": (payload.get("name") or "").strip()[:100],
        "given_name": (payload.get("given_name") or "").strip()[:50],
        "family_name": (payload.get("family_name") or "").strip()[:50],
        "picture": (payload.get("picture") or "").strip()[:500],
        "locale": (payload.get("locale") or "").strip()[:20],
    }
