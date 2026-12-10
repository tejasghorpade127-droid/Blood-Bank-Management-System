# LifeLine Blood Bank

## Offline demo mode

1. Copy the environment template:

   ```powershell
   Copy-Item .env.example .env
   ```

2. Keep `SEED_DATA=true` and set `SEED_ADMIN_USERNAME` / `SEED_ADMIN_PASSWORD` in `.env`.
3. Start the app:

   ```powershell
   npm.cmd run dev
   ```

Open the Vite URL printed in the terminal (usually `http://127.0.0.1:5173`). In this mode, the app uses local sample data and browser storage for demo accounts. It does not call `/api`, start the API server, or connect to MySQL. The seeded admin uses the credentials in `SEED_ADMIN_USERNAME` and `SEED_ADMIN_PASSWORD`.

Offline mode is for local demos only: its admin credentials are included in the frontend bundle and are not a production security boundary.
Administrators can add records from each management page. In offline mode, new records are saved in that browser's local storage; they are not written to MySQL.

## MySQL-backed mode

Set `SEED_DATA=false` in `.env` to use the API and MySQL. Import `Blood_Bank_Management_System` if needed; **do not rerun `p1.sql` on a database you need to keep** because it starts by dropping that database. Configure `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `ADMIN_USERNAME`, and `ADMIN_PASSWORD`, then run:

```powershell
npm.cmd run db:setup
npm.cmd run dev
```

In MySQL mode, staff account requests are stored in the database and require administrator approval. Passwords are stored as scrypt hashes, and sessions use HttpOnly cookies. For a local loopback MySQL host (`localhost`, `127.0.0.1`, or `::1`), the driver can retrieve the server RSA key for `sha256_password`. Remote database hosts must use TLS; configure a custom provider CA with `DB_SSL_CA` when required.
Only signed-in administrators can add records; the server validates submitted fields against the selected database table. Enter existing IDs for linked records such as a donation's donor or bank.

## Deploy to Vercel with MySQL

The Vercel deployment includes the Vite frontend and a shared Express API function in `api/[...path].js`. Vercel does not read your local `.env`, and a function cannot connect to MySQL at `127.0.0.1` on your computer.

1. Provision a hosted MySQL database with TLS enabled. Create a dedicated application user with only the permissions the app needs; do not use the MySQL root account.
2. Move the required blood-bank schema and data to that hosted database using the provider's import tools. Do not import `p1.sql` into a database you need to preserve because its first statement drops the database.
3. In the Vercel project's **Settings → Environment Variables**, set the following for Production (and Preview if needed):

   - `SEED_DATA=false`
   - `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, and `DB_PASSWORD`
   - `DB_SSL=true`; set `DB_SSL_CA` only if the provider requires a custom CA certificate
   - `ADMIN_USERNAME` and a strong `ADMIN_PASSWORD`

   Keep database and admin credentials in Vercel's environment settings, not in frontend `VITE_` variables or committed files.
4. Initialize the app's administrator/session tables once against the hosted database by temporarily configuring the local `.env` with those hosted DB settings and running `npm.cmd run db:setup`. This creates only `app_users` and `app_sessions`; it does not import or alter the blood-bank records.
5. Redeploy the Vercel project. Verify `https://your-deployment.vercel.app/api/health` returns `{"status":"ok","database":"connected"}`.

The Vercel function requires `SEED_DATA=false`. Remote MySQL connections require TLS certificate validation; the application rejects remote hosts when `DB_SSL` is not enabled.
