# Legacy Vercel deployment guide

> **For current deployment, use [RENDER_DEPLOYMENT_GUIDE.md](RENDER_DEPLOYMENT_GUIDE.md).** This file documents the older Vercel setup, whose API function still targets the legacy Express server. The Render deployment uses Django and an external MySQL database.

## 1. Project overview

LifeLine is a blood bank coordination app. It supports browser-only demo seed data or the existing Express API with MySQL. The Vercel frontend can run without a database in demo mode.

## 2. Technology stack and versions

- React / React DOM `^19.0.0` (lockfile resolves 19.3.1).
- Vite `^6.0.0` (lockfile resolves 6.4.6) and `@vitejs/plugin-react` 4.x.
- Node.js 20+, npm, and npm lockfile v3.
- Project CSS, DM Sans / Manrope, and Three.js 0.187 for the lazy-loaded heart.
- Express 5, `express-rate-limit`, `mysql2`, and `dotenv` for the API.
- Node built-in `node:test`; no separate lint or type-check command is configured.

The npm security audit reported zero vulnerabilities on 2026-12-10. Re-run it before future releases.

## 3. System requirements

Install Node.js 20+ and npm. GitHub-to-Vercel deployment requires accounts with access to this repository. MySQL is required only for persistent backend mode. A WebGL-capable browser displays the 3D heart.

## 4. Project structure

```text
api/[...path].js       Vercel API function
scripts/dev.js         Local Vite and Express startup
server/                API, database, input validation, setup, and tests
src/App.jsx            Landing, login, dashboard, management pages, navigation
src/HeartScene.jsx     Lazy-loaded Three.js scene
src/config/            API endpoints/base URL and data-mode configuration
src/services/          Shared API client
src/seed-data.js       Browser sample records, demo auth, and persistence
style.css              Responsive application styles
index.html             Vite entry document
vite.config.js         React plugin, build chunks, local API proxy
vercel.json            SPA deep-link rewrite
.env.example           Safe environment template
deployment.md          This guide
```

## 5. Install dependencies

From the repository folder:

```powershell
npm.cmd ci
```

This installs the versions in `package-lock.json`.

## 6. Local development

```powershell
Copy-Item .env.example .env
npm.cmd run dev
```

Open the local URL printed by Vite. The example starts in seed mode and does not need MySQL. VS Code Live Server cannot run the React app by itself.

For local API development, set both `VITE_ENABLE_SEED_DATA=false` and `SEED_DATA=false`, enter local MySQL settings, run `npm.cmd run db:setup`, then `npm.cmd run dev`.

## 7. Environment variables

| Variable | Purpose |
| --- | --- |
| `VITE_ENABLE_SEED_DATA` | Public frontend toggle: `true` uses local seed data; `false` calls the API. |
| `VITE_API_BASE_URL` | Browser API prefix; default `/api`. |
| `VITE_DEMO_ADMIN_USERNAME` | Public demo username. The seed password is the fixed public value `lifeline-demo`; never use real credentials. |
| `SEED_DATA` | Local Express/database-setup seed switch; the dev runner aligns it with the frontend mode. |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | MySQL server configuration. Keep these server-side. |
| `DB_SSL` | Set `true` for remote MySQL. Remote connections require TLS. |
| `DB_SSL_CA` | Optional provider CA certificate. |
| `ADMIN_USERNAME`, `ADMIN_PASSWORD` | Initial administrator created by database setup. Use a unique strong password. |
| `CORS_ORIGINS` | Optional comma-separated allowlist for a separate frontend origin. Leave empty for same-origin API. |
| `PORT` | Local Express port, default `3001`. |

`.env` and `.env.*` are ignored by Git, except `.env.example`. Never put database passwords, private tokens, or real account secrets in `VITE_` variables.

## 8. Enable or disable seed data

For a frontend demo, set `VITE_ENABLE_SEED_DATA=true`. Default demo login: `TT1` / `lifeline-demo`. These are public credentials in the JavaScript bundle, not a security boundary. Seed rows, additions, and demo accounts are stored in the current browser's local storage; they are not shared or backed up.

For MySQL mode, set `VITE_ENABLE_SEED_DATA=false` and configure the API environment. No seed rows are returned in this mode.

## 9. Backend/API configuration

All browser calls go through `src/services/api-client.js`; base URL and paths are in `src/config/api.js`. The client supports JSON, multipart bodies, cookies, supplied authorization headers, request timeouts, and centralized error messages.

Use `VITE_API_BASE_URL=/api` for the Vercel function in this repo. An external backend can use a URL such as `https://api.example.com/api`; it must allow the frontend origin and credentialed requests. Same-origin is preferred for the current HttpOnly cookie session.

## 10. Production build

```powershell
npm.cmd run build
npm.cmd run preview
```

The build output is `dist/`. Three.js is lazy-loaded with the heart scene. Its chunk is about 541 kB minified, so Vite prints a size advisory; it is separate from the initial entry chunk.

## 11. Vercel account setup

Sign in to Vercel using the account that should own the site and confirm it can access the GitHub repository.

## 12. GitHub repository

This checkout's repository is `https://github.com/tejasghorpade127-droid/Blood-Bank-Management-System.git`. For a different repository, create it on GitHub first, then set the local Git remote to that URL.

## 13. Git and ignore rules

This project is already a Git repository on `main`. Inspect with:

```powershell
git status
git remote -v
```

`.gitignore` excludes dependencies, `dist`, environment files, Vercel metadata, logs, and coverage. Do not force-add `.env`.

For a genuinely new project copy (do not repeat these commands in this existing Git repository), initialize and push it with:

```powershell
git init
git branch -M main
git add .
git commit -m "Initial project commit"
git remote add origin <GitHub-repository-URL>
git push -u origin main
```

For an existing checkout that needs a different remote, use `git remote set-url origin <GitHub-repository-URL>` instead of adding a second `origin`.

## 14. Push changes to GitHub

```powershell
git add <changed-files>
git commit -m "Describe the change"
git push origin main
```

Stage only the intended files. Never commit local credentials.

## 15. Connect GitHub to Vercel

In Vercel choose **Add New → Project**, import this GitHub repository, and grant access if asked. Choose `main` as the production branch. Vercel builds pushes to that branch and creates preview deployments for other branches and pull requests.

## 16. Vercel project settings

Vercel can detect Vite. If settings need to be entered manually, use:

- Framework: Vite
- Root: repository root
- Install: `npm ci`
- Build: `npm run build`
- Output: `dist`
- Node.js: 20 or newer

`vercel.json` sends SPA deep links such as `/dashboard` and `/manage/donors` to `index.html`. The API catch-all is in `api/[...path].js`.

## 17. Vercel environment variables

Choose either demo mode or MySQL mode.

### Frontend-only demo

Set these for Production (and Preview if needed):

```text
VITE_ENABLE_SEED_DATA=true
VITE_API_BASE_URL=/api
VITE_DEMO_ADMIN_USERNAME=TT1
```

Demo credentials are public. Do not use this mode for real blood bank operations or personal data. The frontend will not call the API.

### MySQL-backed mode

Provision a remote MySQL database with TLS, import the blood bank schema, then set:

```text
VITE_ENABLE_SEED_DATA=false
VITE_API_BASE_URL=/api
SEED_DATA=false
DB_HOST=<provider host>
DB_PORT=<provider port>
DB_NAME=<database name>
DB_USER=<restricted app user>
DB_PASSWORD=<database password>
DB_SSL=true
ADMIN_USERNAME=<administrator username>
ADMIN_PASSWORD=<strong unique password>
```

Add `DB_SSL_CA` if required by the provider. Keep DB/admin credentials server-side. Never use `127.0.0.1` for a Vercel database host.

## 18. Initialize the database and deploy

**Caution:** `p1.sql` starts with `DROP DATABASE`. Do not run it against a database with data you need. Review/import the schema using your provider's tools or your established migrations.

Initialize the app's auth tables against the hosted database by temporarily using its connection in local `.env` and running:

```powershell
npm.cmd run db:setup
```

This creates/updates `app_users` and `app_sessions`; it does not import the blood bank schema. Remove the temporary DB settings from `.env` afterward. Push to `main` or redeploy from Vercel.

## 19. Test a deployment

- Open the production URL and inspect the landing page and heart.
- In demo mode, sign in and visit each management section; demo data is local to that browser.
- In MySQL mode, open `/api/health`; expected JSON: `{"status":"ok","database":"connected"}`.
- Test admin login, dashboard totals, record search/addition, and staff approval permissions.
- Directly visit and refresh `/login`, `/dashboard`, and `/manage/donors`.
- Check browser console/network and Vercel Function logs if any API response is not JSON.

A hosted database and browser session are required to verify production MySQL flows.

## 20. Custom domain

In Vercel open **Project → Settings → Domains**, add your domain, follow the DNS records shown there, and wait for verification/TLS. Then test the root and nested app paths.

## 21. Troubleshooting

- **Unexpected API response:** inspect `/api/health`, function logs, environment variables, and function routing. Vercel does not read local `.env`.
- **DB connection fails:** use the provider host, check grants/port/TLS, set `DB_SSL=true`, and configure the provider CA if needed.
- **Direct paths 404:** verify `vercel.json` is committed and deployment rebuilt.
- **No rows in MySQL mode:** seed records are intentionally disabled; import the real schema/data.
- **Local API does not start:** check `.env`, MySQL availability, and `npm.cmd run db:setup`.
- **WebGL error:** the interactive heart may be unavailable, but other screens remain independent of the lazy-loaded scene.
- **Runtime rendering error:** the error boundary shows a reload state; inspect the browser console for details.

## 22. Update and redeploy

```powershell
npm.cmd test
npm.cmd run build
git add <changed-files>
git commit -m "Describe the update"
git push origin main
```

Vercel deploys new `main` commits automatically. Pull requests/other branches receive previews. If Git integration is unavailable, install and authenticate the Vercel CLI, then use `npx vercel --prod`.

## 23. Integrate a future backend

Set `VITE_ENABLE_SEED_DATA=false`, configure `VITE_API_BASE_URL`, and update the centralized paths in `src/config/api.js` to match the backend contract. Keep the same-origin proxy where possible for the current HttpOnly cookie model. For a separate origin, use an explicit CORS origin allowlist; do not use wildcard origins with credentials.

## 24. Quality checks and limitations

```powershell
npm.cmd test
npm.cmd run build
npm.cmd audit --audit-level=high
```

The current unit suite covers API client request/errors, seed records/auth, password hashing, and input validation. No browser automation, lint, or type checker is configured. This environment had no interactive browser for end-to-end responsive visual checks. The production build reports a roughly 541 kB lazy Three.js chunk advisory.

## 25. Rollback and maintenance

To roll back, open **Vercel → Deployments**, select a known-good deployment, and promote it to production. A frontend rollback does not undo database changes; back up data and manage schema migrations separately.

Before each release:

- Run tests, production build, and npm audit.
- Review the staged diff and keep `.env` out of commits.
- Verify preview environment variables and production API health.
- Inspect Vercel build/function and database provider logs.
- Back up production data before schema changes and rotate any exposed credentials.

## Deployment readiness assessment

The production build and automated unit suite pass, and the frontend can deploy as a Vercel demo with seed data. Persistent production operations still require a hosted MySQL database, safe schema import, and Vercel server environment configuration. Do not treat browser seed mode as a production blood bank system.
