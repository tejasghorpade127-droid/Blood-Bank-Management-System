# LifeLine Render deployment guide

This repository has a React/Vite frontend and a Django REST Framework API. Deploy Django on Render and the Vite frontend on Vercel. The frontend API client supports an absolute API base URL, bearer access tokens, and an HttpOnly refresh-token cookie. The older `server/` Express implementation and `api/` Vercel adapter are legacy code and are not part of this deployment.

## Render configuration in this repository

The root `render.yaml` defines the Render API service only:

- `lifeline-api`: Python web service, Django/Gunicorn, port supplied by Render, WhiteNoise static assets, and a health check at `/api/health/`.

Vercel serves the frontend and applies the SPA fallback in `vercel.json`.

The API uses a separately hosted MySQL instance. Render Postgres is not used. Django's `bloodbank` models are `managed = False`, so they read and write the existing blood bank tables but do not create or alter those tables through Django migrations. Django migrations create the authentication and JWT support tables. Review those migrations and take a database backup before applying them to any database that contains important data.

Do not run `p1.sql` against the existing local database. Export the existing database with a MySQL dump tool and import it into Railway. Render's `preDeployCommand` applies Django migrations and requires a paid Render web service.

## Exact Render commands

**Django web service build command** (from repository root):

```sh
pip install -r backend/requirements.txt && python backend/manage.py collectstatic --noinput
```

**Django web service pre-deploy command:**

```sh
python backend/manage.py migrate --noinput
```

This runs only Django migrations. It does not import `p1.sql` or modify the unmanaged blood bank tables. Check the existing database schema and back it up before applying migrations.

**Django web service start command:**

```sh
gunicorn --chdir backend lifeline_backend.wsgi:application --bind 0.0.0.0:$PORT
```

**React static site build command:**

```sh
npm ci && npm run build
```

**React publish directory:**

```text
dist
```

## Environment variables

Create each variable on the indicated service in Render Dashboard → service → **Environment**. The included `render.yaml` also declares the services and variables. Values marked secret must be entered in Render and must not be committed to the repository.

### Django web service

| Variable | Value / instructions |
|---|---|
| `DJANGO_SECRET_KEY` | Generate a unique strong random secret in Render. The Blueprint can generate one for a new service. |
| `DJANGO_DEBUG` | `false` |
| `DJANGO_ALLOWED_HOSTS` | The API hostname only, without scheme; e.g. `lifeline-api.onrender.com`. Add any API custom domain. Render's `RENDER_EXTERNAL_HOSTNAME` is also added automatically. |
| `DB_ENGINE` | `django.db.backends.mysql` |
| `DB_NAME` | Database name from the external MySQL provider. |
| `DB_USER` | Restricted MySQL application user. |
| `DB_PASSWORD` | MySQL password; mark as secret. |
| `DB_HOST` | External provider's MySQL hostname, not `localhost` or `127.0.0.1`. |
| `DB_PORT` | Railway TCP Proxy port from `MYSQL_PUBLIC_URL`; it can differ from `3306`. |
| `DB_SSL` | `true`; the production settings reject non-MySQL or non-TLS database configuration. |
| `DB_SSL_CA` | Optional provider CA certificate if the provider requires a CA bundle. Leave unset if the provider supports verified TLS without one. |
| `GOOGLE_CLIENT_ID` | Google OAuth web client ID. Must match the frontend's client ID. |
| `GOOGLE_CLIENT_SECRET` | Optional/unused by the current Google Identity Services ID-token verification flow. Store only in Render if you later enable a server-side OAuth code flow. |
| `CORS_ALLOWED_ORIGINS` | Exact HTTPS origin of the Vercel frontend, without a path. Comma-separated if multiple frontends are used. |
| `CSRF_TRUSTED_ORIGINS` | Same exact HTTPS frontend origin(s). |
| `FRONTEND_URL` | Exact HTTPS frontend origin; no trailing path. |
| `JWT_REFRESH_COOKIE_SAMESITE` | `None` for cross-origin frontend/API requests. Production cookie is Secure and HttpOnly. |
| `DJANGO_SECURE_SSL_REDIRECT` | `true`; Render terminates TLS and forwards the HTTPS scheme to Django. |
| `JWT_ACCESS_TOKEN_LIFETIME_MINUTES` | Optional; defaults to `15`. |
| `JWT_REFRESH_TOKEN_LIFETIME_DAYS` | Optional; defaults to `7`. |
| `DB_CONN_MAX_AGE` | Optional; defaults to `60` seconds. |
| `ADMIN_USERNAME` | Optional; used only by the `ensure_admin` management command. |
| `ADMIN_PASSWORD` | Optional secret; required only when intentionally running `ensure_admin`. Do not use the demo password. |

Render provides `PORT`; the start command binds Gunicorn to `0.0.0.0:$PORT`. Do not add a fixed `PORT` value.

### Vercel frontend

| Variable | Value / instructions |
|---|---|
| `VITE_API_BASE_URL` | Full Django API prefix ending in `/api`, e.g. `https://lifeline-api.onrender.com/api`. This value is compiled into the frontend at build time. |
| `VITE_GOOGLE_CLIENT_ID` | Same Google web client ID as `GOOGLE_CLIENT_ID` on Django. This is a public client ID, not a secret. |
| `VITE_ENABLE_SEED_DATA` | `false`. Never enable browser seed/demo mode for production. |

Set these in the Vercel project's Production environment and trigger a new deployment after changing them. Do not place database credentials, `DJANGO_SECRET_KEY`, or Google client secret in any `VITE_` variable.

## Step-by-step Render setup

1. Confirm the project is pushed to the Git repository that Render can access. Keep `.env` out of Git; it is ignored by `.gitignore`.
2. Provision Railway MySQL, enable its TCP Proxy for Render access, and import the existing MySQL database. Use a least-privilege application account and confirm TLS is available.
3. Back up the database. Do not run the Express `npm run db:setup` command for the Django deployment.
4. In Render, create the Django API service from this repository using the root render.yaml. It creates only the backend. Import the repository separately into Vercel for the frontend.
5. Set the backend environment variables. For `DJANGO_ALLOWED_HOSTS`, use the API service's `.onrender.com` hostname. Set `DB_HOST` and `DB_PORT` from Railway's public TCP Proxy URL, not Railway's private host and port.
6. Render runs `python backend/manage.py migrate --noinput` before each deploy. Review pending migrations and back up the database before applying them.
7. After Vercel provides its production hostname, set backend `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS`, and `FRONTEND_URL` to that HTTPS origin. Set backend `DJANGO_ALLOWED_HOSTS` to the API hostname.
8. Set Vercel's `VITE_API_BASE_URL` to `https://<api-host>/api`, `VITE_GOOGLE_CLIENT_ID` to the web client ID, and `VITE_ENABLE_SEED_DATA=false`. Trigger a fresh frontend deployment; Vite embeds these values during build.
9. Confirm the backend deployment is healthy at `https://<api-host>/api/health/` and the frontend loads at its Vercel URL.
10. In Google Cloud Console → **APIs & Services → Credentials**, edit the OAuth 2.0 Web client. Add the Vercel frontend hostname (and any production custom domain) under **Authorized JavaScript origins**. The current GIS flow sends an ID token to Django and has no OAuth redirect URI. Use the same client ID in Render and Vercel. Keep the client secret private; this app's current GIS flow does not use it.
11. If using custom domains, update the CORS, CSRF, frontend URL, and allowed-host values, then redeploy the affected services. Keep HTTPS enabled.

## Existing database and account considerations

The blood bank models are unmanaged and expect the existing 12 MySQL domain tables. The migration history currently contains Django authentication migrations, but it does not contain migrations for the blood bank domain tables. The first Django migration creates Django's `authentication_user` table and associated auth tables. It does **not** import the legacy Express `app_users`/`app_sessions` accounts. If the database already has Express users, do not assume those accounts or password hashes will work through Django; plan a reviewed account migration or password reset before switching those users to the Django service. No account data is deleted by this guide.

The optional `ensure_admin` command creates or updates the configured Django admin account and resets its password each time it runs. Run it only intentionally, with a unique `ADMIN_PASSWORD`. It is not part of the build or migration command.

## API and authentication checks

The React app uses `src/config/api.js` and `src/services/api-client.js`. It sends bearer access tokens, includes credentials for the refresh cookie when using an absolute API URL, and retries a 401 once after the cookie refresh request. Django exposes the corresponding routes under `/api/`, including:

- `GET /api/health/`
- `POST /api/auth/login/`, `/api/auth/register/`, `/api/auth/google/`, `/api/auth/logout/`
- `GET /api/auth/me/`
- `POST /api/auth/token/refresh/`, `/api/auth/token/verify/`
- `GET /api/dashboard/`, `/api/records/<section>/`, `/api/staff/pending/`
- `POST`, `PATCH`, and `DELETE` record routes and staff status route

Use HTTPS for both services. The refresh cookie is `Secure`, `HttpOnly`, and `SameSite=None`, and Django CORS allows credentials only for the configured frontend origins. Do not use wildcard CORS origins.

## Deployment verification checklist

- Backend service starts with Gunicorn and `DEBUG=False`; Render health check `/api/health/` succeeds.
- `GET /api/health/database/` succeeds when supplied a valid authenticated bearer token.
- Frontend and backend environment values use the deployed service hostnames and have no placeholder domains.
- Browser network panel shows frontend calls going to `https://<api-host>/api/...`, not the frontend `/api` route.
- Login returns an access token and sets the refresh cookie; `/api/auth/me/` succeeds with the bearer token.
- Refresh rotates the refresh cookie and returns a new access token; logout clears/blacklists the refresh token.
- Google sign-in works with the deployed frontend origin authorized in Google Cloud Console.
- Registration, dashboard, record searches, admin record CRUD, and staff approval behave with the intended roles.
- Refresh browser routes such as `/dashboard` and `/manage/donors`; both should serve the React app.
- Confirm production has `VITE_ENABLE_SEED_DATA=false`; inspect browser console and Render logs for CORS, TLS, or database errors.
- Verify the external MySQL schema and sample records are intact. Do not rely on demo seed records.

## Validation performed before deployment

The following local checks were run for this deployment preparation:

- `python -m pip check`: passed with no broken requirements.
- `python backend/manage.py check` and a production `check --deploy` with temporary validation-only environment values: passed with no issues.
- `python backend/manage.py migrate --check`, `showmigrations --plan`, and `makemigrations --check --dry-run`: passed; migrations were inspected and not applied. All listed migrations were already marked applied in the configured local database.
- `python backend/manage.py test authentication bloodbank`: 11 tests passed. Coverage includes Google token/JWT behavior, health, dashboard, record CRUD, and role restrictions.
- `npm test`: 18 tests passed.
- `python backend/manage.py collectstatic --noinput`: 154 static files collected.
- `npm run build`: passed. A separate build smoke check confirmed the absolute API base URL and public Google client ID were embedded from frontend environment variables.
- `git diff --check`: passed.

No tests or migrations were run against the future Render MySQL service. The local HTTP health check cannot confirm the future Render hostname, external MySQL firewall/TLS, existing hosted schema, cross-origin browser cookie behavior, or live Google OAuth configuration; those require the deployed services. The original bare `manage.py test` invocation found zero tests from the repository root, so the apps were named explicitly in the passing command above.

## Official Render references

- [Deploy a Django app on Render](https://render.com/docs/deploy-django)
- [Render Blueprint specification](https://render.com/docs/blueprint-spec)
- [Render deploy steps and pre-deploy commands](https://render.com/docs/deploys)
- [Render static sites](https://render.com/docs/static-sites)
- [Render environment variables and secrets](https://render.com/docs/configure-environment-variables)
