# LifeLine Blood Bank Management System

LifeLine is a React 19 single-page application built with Vite 6. It supports a browser-only demonstration mode and a MySQL-backed API mode. The frontend can deploy to Vercel without a database when seed mode is enabled.

## Quick start

```powershell
Copy-Item .env.example .env
npm.cmd ci
npm.cmd run dev
```

Open the local URL printed by Vite. The checked-in example config enables seed data. The demo admin defaults to `TT1` / `lifeline-demo`; those are public demo credentials and must not be used for real accounts.

## Deployment

See [deployment.md](deployment.md) for environment variables, seed and API modes, Vercel setup, GitHub workflow, testing, and troubleshooting.
See [project-audit.md](project-audit.md) for the stack audit, verification results, and known limitations.

## Important data note

Seed records and demo accounts are stored in the current browser's local storage. They are not shared across devices and are not a production authentication boundary. MySQL mode is required for persistent, shared records and real staff accounts. `p1.sql` begins by dropping its database; do not run it against a database that contains data you need to keep.
