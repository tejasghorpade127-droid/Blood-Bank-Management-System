# LifeLine project audit

> **Historical audit:** this audit describes the prior Vercel/Express setup. For the current Django + MySQL Render plan and latest checks, see [RENDER_DEPLOYMENT_GUIDE.md](RENDER_DEPLOYMENT_GUIDE.md).

**Audit date:** 2026-12-10
**Scope:** Existing repository and Vercel deployment path; no new framework or project created.

## Executive summary

The repository is a React 19 / Vite 6 single-page app with an optional Express 5 and MySQL backend. Its frontend now supports Vercel SPA deep links, a browser-only demo mode, centralized API configuration, history-aware routes, a 404 page, and a render error boundary. Production build and automated unit tests pass in both frontend data modes. The npm audit reports zero vulnerabilities.

**Assessment: READY WITH MINOR WARNINGS** for a frontend-only seed/demo deployment. A persistent production blood-bank service still needs a hosted MySQL instance, a reviewed/imported schema, and Vercel server environment variables. The seed mode is not appropriate for real data or real authentication.

## Detected stack

- Framework: React 19 single-page application built by Vite 6.
- Languages: JavaScript, JSX, CSS, SQL, and JSON.
- Locked installed versions at audit: React / React DOM 19.3.1, Vite 6.4.6, `@vitejs/plugin-react` 4.7.0, Three.js 0.187.0, Express 5.3.0, `mysql2` 3.26.5, `express-rate-limit` 8.7.5, `dotenv` 18.0.10, `cross-env` 10.1.0.
- Package manager: npm with `package-lock.json` lockfile v3.
- Runtime: Node.js 20 or newer (`engines.node`). The host used for verification was Node 24.20.0 / npm 11.19.0.
- UI: project-owned CSS; no component framework. The 3D heart is lazy-loaded.
- Routing: small History API route helper; Vercel SPA rewrite maps deep links to `index.html`.
- Backend: Express catch-all Vercel Function, local Express runner, and MySQL connection pool.

## Architecture and configuration

- `src/config/api.js` contains the configurable browser API base and endpoint paths.
- `src/services/api-client.js` centralizes fetch, JSON and multipart handling, credentials, bearer header support, timeout, HTTP errors, network failures, and non-JSON API responses.
- `VITE_API_BASE_URL` defaults to same-origin `/api`. No API URL is embedded in individual UI components.
- `VITE_ENABLE_SEED_DATA` selects browser seed mode. In seed mode, the app skips API startup requests and uses browser local storage. The local runner aligns the API process with this mode.
- MySQL mode requires `VITE_ENABLE_SEED_DATA=false`, `SEED_DATA=false`, and server-only DB credentials. Remote MySQL requires TLS.
- Server auth uses database-backed sessions with HttpOnly cookies, scrypt password hashes, and rate-limited login/register endpoints. Seed demo auth is client-side and is not a security boundary.
- `p1.sql` starts with `DROP DATABASE`; its destructive behavior is called out in README and deployment instructions.
- `.gitignore` excludes `.env*` (except `.env.example`), dependencies, build output, Vercel metadata, logs, and coverage.
- No source map generation, `dangerouslySetInnerHTML`, or client-side use of database credentials was found in the audited code paths.

## Issues found and fixed

1. API requests and endpoint strings were embedded in `App.jsx`; moved into a shared API service and config.
2. API failures that returned HTML were displayed as a misleading local `.env` instruction; now errors include status and suggest checking API deployment/configuration.
3. API requests lacked timeout and multipart handling; added both while preserving same-origin cookie behavior and forwarding caller headers.
4. Frontend seed mode used the server `SEED_DATA` name only; added the explicit `VITE_ENABLE_SEED_DATA` toggle and kept the server switch separate.
5. No route state in the URL, deep-link rewrite, or branded 404 existed; added `/login`, `/dashboard`, `/manage/:section`, browser history handling, unknown-route UI, and Vercel rewrite config.
6. A render exception could leave the root blank; added a React error boundary and initial loading state.
7. Session-expiration responses did not return an active user to sign-in; centralized 401 signaling and a sign-in notice were added.
8. Demo seed data supported only add/read/search; seed mode now supports local edit/delete as well. MySQL mode shows no fake rows and only exposes backend-supported writes.
9. The API had no configurable CORS allowlist for future split-origin use; added exact-origin `CORS_ORIGINS` handling. Same-origin remains the recommended deployment for cookie auth.
10. Vercel deep links lacked an SPA fallback; added the documented `/index.html` rewrite.
11. Node runtime requirement and deployment instructions were undocumented; set Node 20+ and added `deployment.md`.
12. `concurrently` is present in the existing manifest but not referenced by a project script; it is unnecessary and can be removed in a future lockfile maintenance pass. `cross-env` is retained because it ensures builds explicitly run with `NODE_ENV=production`.
13. Demo password environment injection was removed from the browser config. Seed mode uses the fixed public demo password `lifeline-demo`; it is intentionally not secret.

## Vercel compatibility

- Vite framework detection and `dist` output are compatible.
- Production command: `npm run build`.
- Install command: `npm ci`.
- `vercel.json` supplies the client-side route fallback.
- `/api/*` is served by the root `api/[...path].js` function; API should be used only when Vercel server environment has MySQL configuration.
- Static frontend demo mode needs `VITE_ENABLE_SEED_DATA=true`; no database is required for that mode.
- Production persistent mode requires hosted MySQL, `DB_SSL=true`, and server-side credentials in Vercel settings. Local `127.0.0.1` cannot be used from Vercel.
- No SSR or image optimization setup is needed by this app.

## Quality checks performed

- `npm.cmd ls --depth=0`: dependency tree resolved without missing direct packages.
- `npm.cmd test`: 16 tests passed, 0 failed. Coverage includes API client behavior, URL/route mapping and 404 selection, seed search/dashboard/local CRUD, seed auth, server password hashing, and record validation.
- `npm.cmd run build`: passed with frontend API mode selected.
- `VITE_ENABLE_SEED_DATA=true npm run build` equivalent: passed in seed mode.
- Rebuilt with seed mode false after the seed-mode check so local ignored `dist/` represents API mode.
- `npm.cmd audit --audit-level=high`: zero vulnerabilities reported.
- `npm.cmd ci` encountered a Windows file-lock error while removing the esbuild executable. A subsequent lockfile-respecting `npm.cmd install --ignore-scripts` completed; `npm ls --depth=0` matched the locked direct versions, and the tests/build then passed.
- `git diff --check`: no whitespace errors.
- Vercel, package, and lock JSON files parsed successfully.

## Known limitations and warnings

- The Three.js chunk is about 541 kB minified (about 134 kB gzip). It is deferred with the heart scene; Vite still reports a chunk-size advisory.
- No interactive browser automation is installed in this project/session, so visual checks at phone/tablet/desktop sizes and real click-through end-to-end tests could not be performed here. Route parsing and production bundle builds were tested.
- Hosted MySQL, Vercel account settings, and production credentials were not available in this audit. Persistent API mode therefore was not end-to-end verified against a live database.
- Seed rows, local edits, and seed staff accounts are browser-local and can be cleared by the user. Never use them for real operations.
- The MySQL API currently supports record reads/search and creation; record edit/delete controls are intentionally shown only in local seed demo mode until the backend contract supports those mutations.
- There is no dedicated lint or type-check script. `npm test` and production builds are the configured automated checks.

## Files created or updated

See the final response for the exact change list. Main additions include `deployment.md`, `vercel.json`, the API/config modules, route and API tests, and the error boundary.
