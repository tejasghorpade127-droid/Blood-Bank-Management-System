import "dotenv/config";

const adminUsername = (process.env.ADMIN_USERNAME || "TT1").trim();
const adminPassword = process.env.ADMIN_PASSWORD;
const seedDataSetting = (process.env.VITE_ENABLE_SEED_DATA ?? process.env.SEED_DATA ?? "false").trim().toLowerCase();

if (!["true", "false"].includes(seedDataSetting)) {
  throw new Error("SEED_DATA must be set to either true or false in .env.");
}
if (seedDataSetting === "true") {
  console.log("SEED_DATA=true: offline mode; database setup skipped.");
  process.exit(0);
}

if (!adminPassword || adminPassword.trim().toLowerCase().startsWith("replace_with_")) {
  throw new Error("Set ADMIN_PASSWORD in .env to your chosen local admin password before running npm run db:setup.");
}

const { pool } = await import("./db.js");
const { hashPassword } = await import("./passwords.js");

try {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS app_users (
      user_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      full_name VARCHAR(100) NOT NULL,
      username VARCHAR(32) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
      role ENUM('admin', 'staff') NOT NULL DEFAULT 'staff',
      account_status ENUM('pending', 'active', 'rejected') NOT NULL DEFAULT 'pending',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS app_sessions (
      session_id CHAR(64) NOT NULL PRIMARY KEY,
      user_id BIGINT UNSIGNED NOT NULL,
      expires_at DATETIME NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_app_sessions_expiry (expires_at),
      CONSTRAINT fk_app_sessions_user FOREIGN KEY (user_id)
        REFERENCES app_users(user_id) ON DELETE CASCADE
    ) ENGINE=InnoDB
  `);

  const passwordHash = await hashPassword(adminPassword);
  await pool.execute(
    `INSERT INTO app_users (full_name, username, password_hash, role, account_status)
     VALUES ('LifeLine Administrator', ?, ?, 'admin', 'active')
     ON DUPLICATE KEY UPDATE
       password_hash = VALUES(password_hash),
       role = 'admin',
       account_status = 'active'`,
    [adminUsername, passwordHash],
  );

  console.log(`Database is ready. Admin account "${adminUsername}" is active.`);
} finally {
  await pool.end();
}
