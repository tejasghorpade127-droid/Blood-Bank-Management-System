import "dotenv/config";

const seedSetting = (process.env.SEED_DATA || "false").trim().toLowerCase();
if (!["true", "false"].includes(seedSetting)) {
  throw new Error("SEED_DATA must be set to either true or false in .env.");
}
if (seedSetting === "true") {
  if (process.env.VERCEL === "1") {
    throw new Error("The Vercel API requires SEED_DATA=false and hosted MySQL credentials.");
  }
  console.log("SEED_DATA=true: API server disabled; no MySQL connection will be made.");
  process.exit(0);
}

const [
  { createHash, randomBytes },
  { default: express },
  { rateLimit },
  { pool },
  { hashPassword, verifyPassword },
  { describeRecordFields, normalizeRecordInput },
] = await Promise.all([
  import("node:crypto"),
  import("express"),
  import("express-rate-limit"),
  import("./db.js"),
  import("./passwords.js"),
  import("./record-input.js"),
]);

const app = express();
const port = Number(process.env.PORT || 3001);
const sessionCookie = "lifeline_session";
const sessionDurationMs = 8 * 60 * 60 * 1000;
const dummyPasswordHash = await hashPassword("lifeline-invalid-password");
const field = (key, label) => ({ key, label });
const recordDefinitions = {
  donors: {
    table: "donor",
    orderBy: "donor_id",
    select: "donor_id AS id, name, age, blood_group AS bloodGroup, phone, city, email",
    search: ["name", "blood_group", "phone", "city", "email"],
    columns: [
      field("id", "ID"), field("name", "Name"), field("age", "Age"),
      field("bloodGroup", "Blood group"), field("phone", "Phone"),
      field("city", "City"), field("email", "Email"),
    ],
  },
  recipients: {
    table: "recipient",
    orderBy: "recipient_id",
    select: "recipient_id AS id, hospital_id AS hospitalId, name, age, blood_group AS bloodGroup, phone, city, gender",
    search: ["name", "blood_group", "phone", "city", "gender"],
    columns: [
      field("id", "ID"), field("name", "Name"), field("age", "Age"),
      field("bloodGroup", "Blood group"), field("gender", "Gender"),
      field("phone", "Phone"), field("city", "City"), field("hospitalId", "Hospital ID"),
    ],
  },
  hospitals: {
    table: "hospital",
    orderBy: "hospital_id",
    select: "hospital_id AS id, Address AS address, city, phone, register_number AS registerNumber, contact_persson AS contactPerson",
    search: ["Address", "city", "phone", "contact_persson"],
    columns: [
      field("id", "ID"), field("address", "Address"), field("city", "City"),
      field("phone", "Phone"), field("registerNumber", "Registration"),
      field("contactPerson", "Contact person"),
    ],
  },
  blood_banks: {
    table: "blood_bank",
    orderBy: "bank_id",
    select: "bank_id AS id, bank_name AS bankName, address, city, state, phone, email",
    search: ["bank_name", "address", "city", "state", "phone", "email"],
    columns: [
      field("id", "ID"), field("bankName", "Blood bank"), field("address", "Address"),
      field("city", "City"), field("state", "State"), field("phone", "Phone"),
      field("email", "Email"),
    ],
  },
  blood_stock: {
    table: "blood_stock",
    orderBy: "stock_id",
    select: "stock_id AS id, bank_id AS bankId, blood_group AS bloodGroup, component_type AS componentType, units_available AS unitsAvailable, collection_date AS collectionDate, expiry_date AS expiryDate",
    search: ["blood_group", "component_type", "bank_id"],
    columns: [
      field("id", "ID"), field("bankId", "Bank ID"), field("bloodGroup", "Blood group"),
      field("componentType", "Component"), field("unitsAvailable", "Units"),
      field("collectionDate", "Collected"), field("expiryDate", "Expires"),
    ],
  },
  blood_donation: {
    table: "blood_donation",
    orderBy: "donation_id",
    select: "donation_id AS id, donor_id AS donorId, bank_id AS bankId, donation_date AS donationDate, blood_group AS bloodGroup, quantity, hemoglobin_level AS hemoglobinLevel, donation_status AS status",
    search: ["blood_group", "donation_status", "donor_id", "bank_id"],
    columns: [
      field("id", "ID"), field("donorId", "Donor ID"), field("bankId", "Bank ID"),
      field("donationDate", "Date"), field("bloodGroup", "Blood group"),
      field("quantity", "Quantity (ml)"), field("hemoglobinLevel", "Hemoglobin"),
      field("status", "Status"),
    ],
  },
  blood_request: {
    table: "blood_request",
    orderBy: "request_id",
    select: "request_id AS id, recipient_id AS recipientId, hospital_id AS hospitalId, blood_group AS bloodGroup, request_date AS requestDate, priority, request_status AS status",
    search: ["blood_group", "priority", "request_status", "recipient_id", "hospital_id"],
    columns: [
      field("id", "ID"), field("recipientId", "Recipient ID"), field("hospitalId", "Hospital ID"),
      field("bloodGroup", "Blood group"), field("requestDate", "Date"),
      field("priority", "Priority"), field("status", "Status"),
    ],
  },
  blood_transaction: {
    table: "blood_transaction",
    orderBy: "transaction_id",
    select: "transaction_id AS id, request_id AS requestId, stock_id AS stockId, transaction_date AS transactionDate, units_issued AS units, transaction_type AS type, status",
    search: ["transaction_type", "status", "request_id", "stock_id"],
    columns: [
      field("id", "ID"), field("requestId", "Request ID"), field("stockId", "Stock ID"),
      field("transactionDate", "Date"), field("units", "Units"),
      field("type", "Type"), field("status", "Status"),
    ],
  },
  doctors: {
    table: "doctor",
    orderBy: "doctor_id",
    select: "doctor_id AS id, doctor_name AS name, specilization AS specialization, hospital_id AS hospitalId, phone, email, experience, licence_number AS licenceNumber",
    search: ["doctor_name", "specilization", "phone", "email", "licence_number"],
    columns: [
      field("id", "ID"), field("name", "Doctor"), field("specialization", "Specialization"),
      field("hospitalId", "Hospital ID"), field("phone", "Phone"), field("email", "Email"),
      field("experience", "Experience (years)"), field("licenceNumber", "Licence"),
    ],
  },
  staff: {
    table: "staff",
    orderBy: "staff_id",
    select: "staff_id AS id, staff_name AS name, gender, phone, email, address, role, salary",
    search: ["staff_name", "gender", "phone", "email", "role"],
    adminOnly: true,
    columns: [
      field("id", "ID"), field("name", "Name"), field("gender", "Gender"),
      field("phone", "Phone"), field("email", "Email"), field("address", "Address"),
      field("role", "Role"), field("salary", "Salary"),
    ],
  },
  blood_test: {
    table: "blood_test",
    orderBy: "test_id",
    select: "test_id AS id, donation_id AS donationId, donor_id AS donorId, blood_group AS bloodGroup, HIV_result AS hivResult, Hepatitis_result AS hepatitisResult, malaria_result AS malariaResult, test_date AS testDate",
    search: ["blood_group", "HIV_result", "Hepatitis_result", "malaria_result", "donor_id"],
    columns: [
      field("id", "ID"), field("donationId", "Donation ID"), field("donorId", "Donor ID"),
      field("bloodGroup", "Blood group"), field("hivResult", "HIV"),
      field("hepatitisResult", "Hepatitis"), field("malariaResult", "Malaria"),
      field("testDate", "Test date"),
    ],
  },
  appointment: {
    table: "appointment",
    orderBy: "appointment_id",
    select: "appointment_id AS id, donor_id AS donorId, bank_id AS bankId, appointment_date AS appointmentDate, appointment_time AS appointmentTime, purpose, appointment_status AS status, remarks",
    search: ["purpose", "appointment_status", "remarks", "donor_id", "bank_id"],
    columns: [
      field("id", "ID"), field("donorId", "Donor ID"), field("bankId", "Bank ID"),
      field("appointmentDate", "Date"), field("appointmentTime", "Time"),
      field("purpose", "Purpose"), field("status", "Status"), field("remarks", "Remarks"),
    ],
  },
};
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many attempts. Please wait a while and try again." },
});

app.disable("x-powered-by");
const corsOrigins = new Set((process.env.CORS_ORIGINS || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean));
app.use((request, response, next) => {
  const origin = request.headers.origin;
  if (!origin || !corsOrigins.has(origin)) return next();
  response.setHeader("Access-Control-Allow-Origin", origin);
  response.setHeader("Access-Control-Allow-Credentials", "true");
  response.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
  response.setHeader("Access-Control-Allow-Headers", request.headers["access-control-request-headers"] || "Content-Type, Authorization");
  response.setHeader("Vary", "Origin");
  if (request.method === "OPTIONS") return response.status(204).end();
  return next();
});
app.use(express.json({ limit: "10kb" }));

function cookieValue(request, name) {
  const cookies = request.headers.cookie?.split(";") ?? [];
  const entry = cookies.find((cookie) => cookie.trim().startsWith(`${name}=`));
  return entry ? decodeURIComponent(entry.trim().slice(name.length + 1)) : null;
}

function setSessionCookie(response, token) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  response.setHeader(
    "Set-Cookie",
    `${sessionCookie}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${sessionDurationMs / 1000}${secure}`,
  );
}

function clearSessionCookie(response) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  response.setHeader("Set-Cookie", `${sessionCookie}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`);
}

function sessionHash(token) {
  return createHash("sha256").update(token).digest("hex");
}

async function requireAuth(request, response, next) {
  try {
    const token = cookieValue(request, sessionCookie);
    if (!token) return response.status(401).json({ error: "Please sign in." });

    const [rows] = await pool.execute(
      `SELECT u.user_id, u.full_name, u.username, u.role
       FROM app_sessions s
       JOIN app_users u ON u.user_id = s.user_id
       WHERE s.session_id = ? AND s.expires_at > NOW() AND u.account_status = 'active'`,
      [sessionHash(token)],
    );
    if (!rows.length) {
      clearSessionCookie(response);
      return response.status(401).json({ error: "Your session has expired. Please sign in again." });
    }

    request.user = rows[0];
    request.sessionId = sessionHash(token);
    return next();
  } catch (error) {
    return next(error);
  }
}

function requireAdmin(request, response, next) {
  if (request.user.role !== "admin") {
    return response.status(403).json({ error: "Administrator access is required." });
  }
  return next();
}

app.get("/api/health", async (_request, response, next) => {
  try {
    await pool.query("SELECT 1");
    response.json({ status: "ok", database: "connected" });
  } catch (error) {
    next(error);
  }
});

app.post("/api/auth/register", authLimiter, async (request, response, next) => {
  try {
    const body = request.body ?? {};
    const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
    const username = typeof body.username === "string" ? body.username.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (fullName.length < 2 || fullName.length > 100) {
      return response.status(400).json({ error: "Enter your name (2 to 100 characters)." });
    }
    if (!/^[A-Za-z0-9_-]{3,32}$/.test(username)) {
      return response.status(400).json({ error: "Username must be 3 to 32 letters, numbers, underscores, or hyphens." });
    }
    if (password.length < 8 || password.length > 128) {
      return response.status(400).json({ error: "Password must be between 8 and 128 characters." });
    }

    const passwordHash = await hashPassword(password);
    await pool.execute(
      `INSERT INTO app_users (full_name, username, password_hash, role, account_status)
       VALUES (?, ?, ?, 'staff', 'pending')`,
      [fullName, username, passwordHash],
    );
    return response.status(201).json({ message: "Account request submitted. An administrator must approve it before you can sign in." });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return response.status(409).json({ error: "That username is already registered." });
    }
    return next(error);
  }
});

app.post("/api/auth/login", authLimiter, async (request, response, next) => {
  try {
    const body = request.body ?? {};
    const username = typeof body.username === "string" ? body.username.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const [rows] = await pool.execute(
      `SELECT user_id, full_name, username, password_hash, role, account_status
       FROM app_users WHERE username = ? LIMIT 1`,
      [username],
    );
    const user = rows[0];
    const validPassword = await verifyPassword(password, user?.password_hash ?? dummyPasswordHash);

    if (!user || !validPassword) {
      return response.status(401).json({ error: "Username or password is incorrect." });
    }
    if (user.account_status === "pending") {
      return response.status(403).json({ error: "Your account is waiting for administrator approval." });
    }
    if (user.account_status !== "active") {
      return response.status(403).json({ error: "This account is not active. Contact an administrator." });
    }

    const token = randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + sessionDurationMs);
    await pool.execute(
      "INSERT INTO app_sessions (session_id, user_id, expires_at) VALUES (?, ?, ?)",
      [sessionHash(token), user.user_id, expiresAt],
    );
    setSessionCookie(response, token);
    return response.json({
      user: {
        id: user.user_id,
        fullName: user.full_name,
        username: user.username,
        role: user.role,
      },
    });
  } catch (error) {
    return next(error);
  }
});

app.get("/api/auth/me", requireAuth, (request, response) => {
  response.json({
    user: {
      id: request.user.user_id,
      fullName: request.user.full_name,
      username: request.user.username,
      role: request.user.role,
    },
  });
});

app.post("/api/auth/logout", requireAuth, async (request, response, next) => {
  try {
    await pool.execute("DELETE FROM app_sessions WHERE session_id = ?", [request.sessionId]);
    clearSessionCookie(response);
    return response.json({ message: "Signed out." });
  } catch (error) {
    return next(error);
  }
});

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

function getStockStatus(units) {
  if (units <= 0) return "Out of Stock";
  if (units <= 5) return "Critical";
  if (units <= 14) return "Low";
  return "Healthy";
}

app.get("/api/dashboard", requireAuth, async (_request, response, next) => {
  try {
    const [[donorCount]] = await pool.query("SELECT COUNT(*) AS total FROM donor");
    const [[bankCount]] = await pool.query("SELECT COUNT(*) AS total FROM blood_bank");
    const [[stockCount]] = await pool.query(
      `SELECT COALESCE(SUM(units_available), 0) AS total FROM blood_stock
       WHERE expiry_date IS NULL OR expiry_date >= CURDATE()`,
    );
    const [[requestCount]] = await pool.query("SELECT COUNT(*) AS total FROM blood_request");
    const [[pendingRequestCount]] = await pool.query(
      `SELECT COUNT(*) AS total FROM blood_request WHERE LOWER(request_status) = 'pending'`,
    );
    const [[completedDonationCount]] = await pool.query(
      `SELECT COUNT(*) AS total FROM blood_donation WHERE LOWER(donation_status) IN ('done', 'completed')`,
    );
    const [[expiringCount]] = await pool.query(
      `SELECT COALESCE(SUM(units_available), 0) AS total FROM blood_stock
       WHERE expiry_date IS NOT NULL AND expiry_date >= CURDATE() AND expiry_date <= DATE_ADD(CURDATE(), INTERVAL 14 DAY)`,
    );

    const [stockRows] = await pool.query(
      `SELECT blood_group AS bloodGroup,
              COALESCE(SUM(CASE WHEN expiry_date IS NULL OR expiry_date >= CURDATE() THEN units_available ELSE 0 END), 0) AS units,
              COALESCE(SUM(units_available), 0) AS totalStored,
              COALESCE(SUM(CASE WHEN expiry_date IS NOT NULL AND expiry_date >= CURDATE() AND expiry_date <= DATE_ADD(CURDATE(), INTERVAL 14 DAY) THEN units_available ELSE 0 END), 0) AS expiringSoon,
              MAX(collection_date) AS lastUpdated
       FROM blood_stock
       GROUP BY blood_group`,
    );
    const stockByGroup = new Map(stockRows.map((row) => [row.bloodGroup, row]));
    const stock = BLOOD_GROUPS.map((group) => {
      const row = stockByGroup.get(group);
      const units = Number(row?.units ?? 0);
      return {
        group,
        bloodGroup: group,
        units,
        totalStored: Number(row?.totalStored ?? 0),
        expiringSoon: Number(row?.expiringSoon ?? 0),
        lastUpdated: row?.lastUpdated ? String(row.lastUpdated).slice(0, 10) : null,
        status: getStockStatus(units),
      };
    });
    const criticalGroups = stock.filter((item) => item.units <= 5).length;

    const [recentDonors] = await pool.query(
      `SELECT donor_id AS id, name, age, blood_group AS bloodGroup, city, phone, email
       FROM donor ORDER BY donor_id DESC LIMIT 12`,
    );

    const [monthlyDonations] = await pool.query(
      `SELECT DATE_FORMAT(donation_date, '%Y-%m') AS month,
              COUNT(*) AS donations,
              COALESCE(SUM(quantity), 0) AS volumeMl
       FROM blood_donation
       WHERE donation_date IS NOT NULL
       GROUP BY DATE_FORMAT(donation_date, '%Y-%m')
       ORDER BY month ASC
       LIMIT 12`,
    );

    const [requestsByStatus] = await pool.query(
      `SELECT COALESCE(request_status, 'Pending') AS status, COUNT(*) AS count
       FROM blood_request
       GROUP BY request_status`,
    );

    const [recentDonations] = await pool.query(
      `SELECT donation_id AS id, blood_group AS bloodGroup, donation_date AS date, donation_status AS status
       FROM blood_donation ORDER BY donation_id DESC LIMIT 4`,
    );
    const [recentRequests] = await pool.query(
      `SELECT request_id AS id, blood_group AS bloodGroup, request_date AS date, priority, request_status AS status
       FROM blood_request ORDER BY request_id DESC LIMIT 4`,
    );

    const recentActivity = [
      ...recentDonors.slice(0, 3).map((d) => ({
        id: `donor-${d.id}`,
        type: "donor",
        title: `Donor registered: ${d.name}`,
        meta: `${d.bloodGroup} · ${d.city}`,
        date: null,
      })),
      ...recentDonations.map((d) => ({
        id: `donation-${d.id}`,
        type: "donation",
        title: `Donation #${d.id} (${d.bloodGroup})`,
        meta: `Status: ${d.status ?? "Recorded"}`,
        date: d.date ? String(d.date).slice(0, 10) : null,
      })),
      ...recentRequests.map((r) => ({
        id: `request-${r.id}`,
        type: "request",
        title: `Request #${r.id} (${r.bloodGroup})`,
        meta: `${r.priority ?? "Normal"} · ${r.status ?? "Pending"}`,
        date: r.date ? String(r.date).slice(0, 10) : null,
      })),
    ].slice(0, 8);

    response.json({
      stats: {
        donors: Number(donorCount.total),
        banks: Number(bankCount.total),
        units: Number(stockCount.total),
        requests: Number(requestCount.total),
        pendingRequests: Number(pendingRequestCount.total),
        completedDonations: Number(completedDonationCount.total),
        expiringUnits: Number(expiringCount.total),
        criticalGroups,
      },
      stock,
      recentDonors,
      analytics: {
        monthlyDonations: monthlyDonations.map((m) => ({
          month: m.month,
          donations: Number(m.donations),
          volumeMl: Number(m.volumeMl),
        })),
        requestsByStatus: requestsByStatus.map((r) => ({
          status: r.status,
          count: Number(r.count),
        })),
        recentActivity,
      },
    });
  } catch (error) {
    next(error);
  }
});

app.get("/api/records/:page", requireAuth, async (request, response, next) => {
  try {
    const definition = Object.hasOwn(recordDefinitions, request.params.page)
      ? recordDefinitions[request.params.page]
      : null;
    if (!definition) return response.status(404).json({ error: "Unknown management section." });
    if (definition.adminOnly && request.user.role !== "admin") {
      return response.status(403).json({ error: "Administrator access is required for this section." });
    }

    const search = typeof request.query.search === "string" ? request.query.search.trim() : "";
    const where = search
      ? `WHERE ${definition.search.map((column) => `\`${column}\` LIKE ?`).join(" OR ")}`
      : "";
    const values = search ? definition.search.map(() => `%${search}%`) : [];
    const [rows] = await pool.execute(
      `SELECT ${definition.select}
       FROM \`${definition.table}\`
       ${where}
       ORDER BY \`${definition.orderBy}\` DESC
       LIMIT 500`,
      values,
    );
    const [schema] = await pool.query(`SHOW COLUMNS FROM \`${definition.table}\``);
    response.json({
      columns: definition.columns,
      rows,
      fields: request.user.role === "admin" ? describeRecordFields(schema) : [],
    });
  } catch (error) {
    next(error);
  }
});

app.post("/api/records/:page", requireAuth, requireAdmin, async (request, response, next) => {
  try {
    const definition = Object.hasOwn(recordDefinitions, request.params.page)
      ? recordDefinitions[request.params.page]
      : null;
    if (!definition) return response.status(404).json({ error: "Unknown management section." });

    const [schema] = await pool.query(`SHOW COLUMNS FROM \`${definition.table}\``);
    let input;
    try {
      input = normalizeRecordInput(request.body, schema);
    } catch (error) {
      return response.status(400).json({ error: error.message });
    }

    const columnNames = input.names.map((name) => `\`${name}\``).join(", ");
    const placeholders = input.names.map(() => "?").join(", ");
    await pool.execute(
      `INSERT INTO \`${definition.table}\` (${columnNames}) VALUES (${placeholders})`,
      input.values,
    );
    return response.status(201).json({ message: "Record added successfully." });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return response.status(409).json({ error: "A record with one of these unique values already exists." });
    }
    if (error.code === "ER_NO_REFERENCED_ROW_2") {
      return response.status(400).json({ error: "A linked record ID does not exist. Check the related table first." });
    }
    if (["ER_DATA_TOO_LONG", "ER_TRUNCATED_WRONG_VALUE", "ER_BAD_NULL_ERROR"].includes(error.code)) {
      return response.status(400).json({ error: "One or more values do not match the database fields." });
    }
    return next(error);
  }
});

app.patch("/api/records/:page/:id", requireAuth, requireAdmin, async (request, response, next) => {
  try {
    const definition = Object.hasOwn(recordDefinitions, request.params.page)
      ? recordDefinitions[request.params.page]
      : null;
    if (!definition) return response.status(404).json({ error: "Unknown management section." });
    const recordId = Number(request.params.id);
    if (!Number.isSafeInteger(recordId) || recordId < 1) {
      return response.status(400).json({ error: "Invalid record ID." });
    }

    const [schema] = await pool.query(`SHOW COLUMNS FROM \`${definition.table}\``);
    let input;
    try {
      input = normalizeRecordInput(request.body, schema);
    } catch (error) {
      return response.status(400).json({ error: error.message });
    }

    const assignments = input.names.map((name) => `\`${name}\` = ?`).join(", ");
    const [result] = await pool.execute(
      `UPDATE \`${definition.table}\` SET ${assignments} WHERE \`${definition.orderBy}\` = ?`,
      [...input.values, recordId],
    );
    if (!result.affectedRows) {
      return response.status(404).json({ error: "Record not found." });
    }
    return response.json({ message: "Record updated successfully." });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return response.status(409).json({ error: "A record with one of these unique values already exists." });
    }
    if (error.code === "ER_NO_REFERENCED_ROW_2") {
      return response.status(400).json({ error: "A linked record ID does not exist. Check the related table first." });
    }
    if (["ER_DATA_TOO_LONG", "ER_TRUNCATED_WRONG_VALUE", "ER_BAD_NULL_ERROR"].includes(error.code)) {
      return response.status(400).json({ error: "One or more values do not match the database fields." });
    }
    return next(error);
  }
});

app.delete("/api/records/:page/:id", requireAuth, requireAdmin, async (request, response, next) => {
  try {
    const definition = Object.hasOwn(recordDefinitions, request.params.page)
      ? recordDefinitions[request.params.page]
      : null;
    if (!definition) return response.status(404).json({ error: "Unknown management section." });
    const recordId = Number(request.params.id);
    if (!Number.isSafeInteger(recordId) || recordId < 1) {
      return response.status(400).json({ error: "Invalid record ID." });
    }

    const [result] = await pool.execute(
      `DELETE FROM \`${definition.table}\` WHERE \`${definition.orderBy}\` = ?`,
      [recordId],
    );
    if (!result.affectedRows) {
      return response.status(404).json({ error: "Record not found." });
    }
    return response.json({ message: "Record deleted successfully." });
  } catch (error) {
    if (error.code === "ER_ROW_IS_REFERENCED_2") {
      return response.status(409).json({ error: "This record is linked to other records and cannot be deleted." });
    }
    return next(error);
  }
});

app.get("/api/staff/pending", requireAuth, requireAdmin, async (_request, response, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT user_id AS id, full_name AS fullName, username, created_at AS createdAt
       FROM app_users WHERE role = 'staff' AND account_status = 'pending'
       ORDER BY created_at ASC`,
    );
    response.json({ staff: rows });
  } catch (error) {
    next(error);
  }
});

app.patch("/api/staff/:id/status", requireAuth, requireAdmin, async (request, response, next) => {
  try {
    const userId = Number(request.params.id);
    const status = request.body?.status;
    if (!Number.isSafeInteger(userId) || userId < 1 || !["active", "rejected"].includes(status)) {
      return response.status(400).json({ error: "Invalid account approval request." });
    }
    const [result] = await pool.execute(
      "UPDATE app_users SET account_status = ? WHERE user_id = ? AND role = 'staff' AND account_status = 'pending'",
      [status, userId],
    );
    if (!result.affectedRows) {
      return response.status(404).json({ error: "Pending staff account not found." });
    }
    return response.json({ message: status === "active" ? "Staff account approved." : "Staff account rejected." });
  } catch (error) {
    return next(error);
  }
});

app.use((error, _request, response, _next) => {
  console.error(error);
  response.status(500).json({ error: "The server could not complete the request. Check the server logs and database connection." });
});

export default app;

if (process.env.VERCEL !== "1") {
  let apiServer;
  try {
    await pool.query("SELECT 1 FROM app_users LIMIT 1");
    await pool.query("DELETE FROM app_sessions WHERE expires_at <= NOW()");
    apiServer = app.listen(port, "127.0.0.1", () => {
      console.log(`LifeLine API listening on http://127.0.0.1:${port}`);
    });
  } catch (error) {
    console.error("Could not start the API. Configure MySQL and run npm run db:setup.", error.message);
    await pool.end();
    process.exit(1);
  }

  for (const signal of ["SIGINT", "SIGTERM"]) {
    process.once(signal, async () => {
      if (apiServer) await new Promise((resolve) => apiServer.close(resolve));
      await pool.end();
      process.exit(0);
    });
  }
}
