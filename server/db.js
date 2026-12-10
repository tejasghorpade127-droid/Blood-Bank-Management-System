import "dotenv/config";
import mysql from "mysql2/promise";

const required = ["DB_HOST", "DB_NAME", "DB_USER"];
const missing = required.filter((name) => !process.env[name]);
const loopbackHosts = new Set(["127.0.0.1", "::1", "localhost"]);
const isLoopbackHost = loopbackHosts.has(process.env.DB_HOST?.toLowerCase());
const sslSetting = (process.env.DB_SSL || "false").trim().toLowerCase();
const placeholders = ["your_mysql_user", "your_mysql_password"];
const hasPlaceholder = ["DB_USER", "DB_PASSWORD"].some((name) =>
  placeholders.includes(process.env[name]?.trim().toLowerCase()),
);

if (missing.length) {
  throw new Error(`Missing database configuration: ${missing.join(", ")}. Copy .env.example to .env and configure it.`);
}
if (hasPlaceholder) {
  throw new Error("Replace the MySQL example values in .env with your actual local MySQL username and password.");
}
if (!["true", "false"].includes(sslSetting)) {
  throw new Error("DB_SSL must be set to either true or false.");
}
if (!isLoopbackHost && sslSetting !== "true") {
  throw new Error("Remote MySQL connections require TLS. Set DB_SSL=true and configure the provider's CA if required.");
}

const sslCa = process.env.DB_SSL_CA?.replace(/\\n/g, "\n");

export const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD || "",
  allowPublicKeyRetrieval:
    isLoopbackHost && process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL !== "false",
  ssl: sslSetting === "true"
    ? { rejectUnauthorized: true, ...(sslCa ? { ca: sslCa } : {}) }
    : undefined,
  waitForConnections: true,
  connectionLimit: process.env.VERCEL === "1" ? 2 : 10,
  queueLimit: 0,
});
