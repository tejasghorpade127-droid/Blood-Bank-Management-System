# LifeLine Blood Bank Management System

LifeLine is a React 19 single-page application built with Vite 6 and a Django REST Framework backend backed by MySQL. Browser seed data is intended only for local demonstration.

## Quick start

```powershell
Copy-Item .env.example .env
npm.cmd ci
npm.cmd run dev
```

Configure the MySQL values in `.env` before running the API mode shown above. To run a browser-only demonstration without a database, set `VITE_ENABLE_SEED_DATA=true`; demo data and the `TT1` / `lifeline-demo` credentials are public and must not be used for real accounts or production.

## Deployment

See [RENDER_DEPLOYMENT_GUIDE.md](RENDER_DEPLOYMENT_GUIDE.md) for the current Render deployment steps. [deployment.md](deployment.md) contains older Vercel/Express deployment notes.
See [project-audit.md](project-audit.md) for the stack audit, verification results, and known limitations.

## Important data note

Seed records and demo accounts are stored in the current browser's local storage. They are not shared across devices and are not a production authentication boundary. MySQL mode is required for persistent, shared records and real staff accounts. `p1.sql` begins by dropping its database; do not run it against a database that contains data you need to keep.
