# AUTH.md — Google Authentication Credentials Setup Guide

This guide walks you step by step through configuring **Google Identity Services (Google Sign-In)**, **MySQL**, and **Django JWT** environment variables for **LifeLine**.

> **How Google Login works in this project:**  
> The React frontend loads Google Identity Services (`https://accounts.google.com/gsi/client`) and renders the official **Sign in with Google** button using `VITE_GOOGLE_CLIENT_ID`. When a user signs in, Google returns a signed **ID token** (`credential`) to the browser, which sends it to `POST /api/auth/google/`. Django verifies the token server-side with `google-auth` against `GOOGLE_CLIENT_ID`, creates or loads the user in MySQL, and issues an application JWT access token (in JSON) and an `HttpOnly` refresh token cookie.  
> Because this project uses the Google Identity Services ID-token flow (`ux_mode: popup` / button), **no backend OAuth callback URL is required**, and `GOOGLE_CLIENT_SECRET` is optional.

---

## A. Google Cloud Console Setup

1. Open the Google Cloud Console: https://console.cloud.google.com/
2. Sign in with your Google account.
3. Create a new Google Cloud project (or select an existing project from the top project dropdown).
4. In the left navigation menu, open **Google Auth Platform** (or **APIs & Services → OAuth consent screen**): https://console.cloud.google.com/auth/overview
5. Configure the **OAuth consent screen / Branding**:
   - Enter **App name** (for example: `LifeLine Blood Bank`).
   - Enter **User support email** and **Developer contact information**.
   - Choose **External** (unless you are restricting exclusively to a Google Workspace organization).
   - Save and continue.
6. Configure **Audience & Test Users**:
   - While your app publishing status is **Testing**, only emails listed under **Test users** can sign in.
   - Add your own Google email address (and any teammates' emails) under **Test users**.
7. Navigate to **Clients** (or **APIs & Services → Credentials**).
8. Click **Create Client** (or **+ Create Credentials → OAuth client ID**).
9. Select **Web application** as the application type.
10. Configure **Authorized JavaScript origins** (see Section C below for exact values).
11. **Authorized redirect URIs**: Leave empty unless you later add a server-side authorization-code redirect flow (this project uses the Google Identity Services ID-token flow, which uses **Authorized JavaScript origins** only).
12. Click **Create** and copy the generated **Client ID** (it ends with `.apps.googleusercontent.com`).

Official Google documentation:
- Google Identity Services (Web): https://developers.google.com/identity/gsi/web/guides/overview
- Get your Google API Client ID: https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid

---

## B. Credentials Required

| Credential | Purpose | Where to obtain | Required? |
| --- | --- | --- | --- |
| `GOOGLE_CLIENT_ID` | Verifies Google ID token audience on Django backend | Google Cloud Console → Clients | **Mandatory** for Google Login |
| `VITE_GOOGLE_CLIENT_ID` | Renders the Google Sign-In button in React frontend (same value as `GOOGLE_CLIENT_ID`) | Google Cloud Console → Clients | **Mandatory** for Google Login |
| `GOOGLE_CLIENT_SECRET` | Server-side OAuth secret (only needed if switching to auth-code flow) | Google Cloud Console → Clients | **Optional** (not used by ID-token flow) |
| `DJANGO_SECRET_KEY` | Cryptographic signing key for Django & JWTs | Generate securely (`python -c "import secrets; print(secrets.token_urlsafe(50))"`) | **Mandatory** in production |
| `DB_NAME` | MySQL database name (`Blood_Bank_Management_System`) | MySQL / database provider | **Mandatory** |
| `DB_USER` | MySQL username | MySQL / database provider | **Mandatory** |
| `DB_PASSWORD` | MySQL password | MySQL / database provider | **Mandatory** |
| `DB_HOST` | MySQL hostname (`127.0.0.1` locally or cloud endpoint) | MySQL / database provider | **Mandatory** |
| `DB_PORT` | MySQL port (`3306`) | MySQL / database provider | **Mandatory** |

---

## C. Google OAuth Configuration

### Authorized JavaScript Origins vs. Authorized Redirect URIs
- **Authorized JavaScript origins** are the exact protocol + domain + port combinations where your **frontend** runs and loads the Google Sign-In button. No trailing slash, no path.
- **Authorized redirect URIs** are backend callback URLs used only in server-side authorization-code flows. Because this project uses Google Identity Services ID tokens sent via `POST /api/auth/google/`, **only Authorized JavaScript origins are required**.

### Examples (replace with your actual URLs)
- **Development frontend:** `http://localhost:5173` and `http://127.0.0.1:5173`
- **Development backend (for reference):** `http://localhost:8000` (Vite proxies `/api` to Django)
- **Production frontend:** `https://your-domain.com`
- **Production backend (for reference):** `https://api.your-domain.com`

> Adding both `http://localhost:5173` and `http://127.0.0.1:5173` in development prevents `origin_mismatch` errors regardless of which loopback URL you open in your browser.

---

## D. Configure the `.env` File

1. Locate `.env` in the **project root** (next to `package.json` and `p1.sql`). If it does not exist, copy `.env.example` to `.env`.
2. Replace every `CHANGE_ME` placeholder with your real values.
3. **Formatting rules:**
   - Do **not** wrap values in quotes unless needed.
   - Do **not** put spaces around `=`.
   - Keep `GOOGLE_CLIENT_ID` and `VITE_GOOGLE_CLIENT_ID` identical.
4. **Never commit `.env` to Git:** `.env` is already listed in `.gitignore`.
5. **Restart Django and Vite** after editing `.env` so both backend and frontend reload the updated variables.

Example `.env` structure (placeholders only):

```env
# Django
DJANGO_SECRET_KEY=CHANGE_ME
DJANGO_DEBUG=True
DJANGO_ALLOWED_HOSTS=localhost,127.0.0.1
DJANGO_PORT=8000

# MySQL
DB_ENGINE=django.db.backends.mysql
DB_NAME=Blood_Bank_Management_System
DB_USER=CHANGE_ME
DB_PASSWORD=CHANGE_ME
DB_HOST=127.0.0.1
DB_PORT=3306
DB_SSL=false

# Google OAuth
GOOGLE_CLIENT_ID=CHANGE_ME
GOOGLE_CLIENT_SECRET=CHANGE_ME_IF_REQUIRED_BY_FLOW
VITE_GOOGLE_CLIENT_ID=CHANGE_ME

# JWT
JWT_ACCESS_TOKEN_LIFETIME_MINUTES=15
JWT_REFRESH_TOKEN_LIFETIME_DAYS=7

# CORS & Frontend
CORS_ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
FRONTEND_URL=http://localhost:5173
```

---

## E. Google Login Activation Checklist

- [ ] Google Cloud project created.
- [ ] Google Auth Platform configured.
- [ ] OAuth consent screen configured.
- [ ] Test users added if app is in Testing mode.
- [ ] OAuth Web Application Client ID generated.
- [ ] Authorized JavaScript origins configured (`http://localhost:5173`, `http://127.0.0.1:5173`, and production domain).
- [ ] `GOOGLE_CLIENT_ID` and `VITE_GOOGLE_CLIENT_ID` added to `.env`.
- [ ] `GOOGLE_CLIENT_SECRET` added if you later enable a server-side auth-code flow.
- [ ] MySQL credentials configured in `.env`.
- [ ] Django database connectivity verified (`GET /api/health/database/`).
- [ ] Google Login tested on localhost.
- [ ] Google Login tested on production domain.
- [ ] Application JWT authentication verified (`/api/auth/me/`, `/api/auth/token/refresh/`, `/api/auth/logout/`).

---

## F. Troubleshooting

| Error / Issue | Cause | Solution |
| --- | --- | --- |
| `Error 400: origin_mismatch` | Browser URL does not match Authorized JavaScript origins | Add the exact `http://localhost:5173` or `https://your-domain.com` origin in Google Cloud Console → Clients. |
| `Error 400: redirect_uri_mismatch` | Redirect URI mismatch (if using a redirect flow) | Verify this app uses ID-token flow (`Authorized JavaScript origins`), or add the exact callback URI if customized. |
| `Error 403: access_denied` / App in testing mode | User email is not in Test Users | Add the user's Google account under **Audience → Test users** or publish the app. |
| `Invalid Google Client ID` / `audience mismatch` | `VITE_GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_ID` differ | Ensure both variables in `.env` contain the exact same Client ID and restart both servers. |
| `Invalid or expired Google ID token` | Clock skew, expired token, or tampered token | Sync system clock and retry signing in to obtain a fresh ID token. |
| `409 Conflict` on Google Login | An unlinked local account with that email already exists | Sign in with your existing username/password or link via administrator. |
| CORS errors in browser | Frontend origin missing from `CORS_ALLOWED_ORIGINS` | Add the exact frontend origin to `CORS_ALLOWED_ORIGINS` in `.env` and restart Django. |
| Django MySQL connection errors | MySQL service stopped or wrong `DB_*` credentials | Start MySQL, verify `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME`, and test `GET /api/health/database/`. |
| JWT authentication failures (`401`) | Expired access token or blacklisted refresh token | Ensure `Authorization: Bearer <access>` is sent and cookies (`credentials: "include"`) are enabled for `/api/auth/token/refresh/`. |

---

## G. Credentials I Need to Configure Manually

1. **`GOOGLE_CLIENT_ID`** — Obtain from Google Cloud Console → Google Auth Platform → Clients (**Mandatory** for Google Login).
2. **`VITE_GOOGLE_CLIENT_ID`** — Same Client ID as `GOOGLE_CLIENT_ID` (**Mandatory** for frontend Google Sign-In button).
3. **`DJANGO_SECRET_KEY`** — Generate a strong random string (**Mandatory** when `DJANGO_DEBUG=False`).
4. **`DB_USER` / `DB_PASSWORD` / `DB_HOST` / `DB_NAME`** — Your MySQL database credentials (**Mandatory**).
5. **`GOOGLE_CLIENT_SECRET`** — Obtain from Google Cloud Console → Clients (**Optional**; not required by the implemented Google Identity Services ID-token flow).
