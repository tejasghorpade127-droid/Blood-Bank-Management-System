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

In MySQL mode, staff account requests are stored in the database and require administrator approval. Passwords are stored as scrypt hashes, and sessions use HttpOnly cookies. For a local loopback MySQL host (`localhost`, `127.0.0.1`, or `::1`), the driver can retrieve the server RSA key for `sha256_password`. For remote database hosts, use TLS or a pinned server public key.
Only signed-in administrators can add records; the server validates submitted fields against the selected database table. Enter existing IDs for linked records such as a donation's donor or bank.
