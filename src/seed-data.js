const dateOffset = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
const authStorageKey = "lifeline-seed-auth-v1";
const recordsStorageKey = "lifeline-seed-records-v1";
const recordChangesStorageKey = "lifeline-seed-record-changes-v1";

const column = (key, label) => ({ key, label });

export const seedTables = {
  donors: {
    columns: [
      column("id", "ID"), column("name", "Name"), column("age", "Age"),
      column("bloodGroup", "Blood group"), column("phone", "Phone"),
      column("city", "City"), column("email", "Email"),
    ],
    rows: [
      { id: 1, name: "Rohi Sharma", age: 22, bloodGroup: "A+", phone: "9000000001", city: "Mumbai", email: "rohi.seed@example.com" },
      { id: 2, name: "Amit Patil", age: 25, bloodGroup: "B+", phone: "9000000002", city: "Thane", email: "amit.seed@example.com" },
      { id: 3, name: "Sneha More", age: 21, bloodGroup: "O+", phone: "9000000003", city: "Pune", email: "sneha.seed@example.com" },
    ],
  },
  recipients: {
    columns: [
      column("id", "ID"), column("name", "Name"), column("age", "Age"),
      column("bloodGroup", "Blood group"), column("gender", "Gender"),
      column("phone", "Phone"), column("city", "City"), column("hospitalId", "Hospital ID"),
    ],
    rows: [
      { id: 1, hospitalId: 1, name: "Bhagyesh Bachhav", age: 19, bloodGroup: "O+", phone: "9300000001", city: "Ambernath", gender: "Male" },
      { id: 2, hospitalId: 2, name: "Anjali Verma", age: 30, bloodGroup: "B+", phone: "9300000002", city: "Thane", gender: "Female" },
      { id: 3, hospitalId: 1, name: "Manish Yadav", age: 45, bloodGroup: "O+", phone: "9300000003", city: "Pune", gender: "Male" },
    ],
  },
  hospitals: {
    columns: [
      column("id", "ID"), column("address", "Address"), column("city", "City"),
      column("phone", "Phone"), column("registerNumber", "Registration"),
      column("contactPerson", "Contact person"),
    ],
    rows: [
      { id: 1, address: "10 Central Avenue", city: "Mumbai", phone: "9100000001", registerNumber: 1001, contactPerson: "Asha Rao" },
      { id: 2, address: "25 Lake Road", city: "Pune", phone: "9100000002", registerNumber: 1002, contactPerson: "Vikram Shah" },
    ],
  },
  blood_banks: {
    columns: [
      column("id", "ID"), column("bankName", "Blood bank"), column("address", "Address"),
      column("city", "City"), column("state", "State"), column("phone", "Phone"),
      column("email", "Email"),
    ],
    rows: [
      { id: 1, bankName: "LifeLine Central Blood Bank", address: "12 Market Street", city: "Mumbai", state: "Maharashtra", phone: "9200000001", email: "central.seed@example.com" },
      { id: 2, bankName: "LifeLine Community Blood Bank", address: "8 Garden Road", city: "Pune", state: "Maharashtra", phone: "9200000002", email: "community.seed@example.com" },
    ],
  },
  blood_stock: {
    columns: [
      column("id", "ID"), column("bankId", "Bank ID"), column("bloodGroup", "Blood group"),
      column("componentType", "Component"), column("unitsAvailable", "Units"),
      column("collectionDate", "Collected"), column("expiryDate", "Expires"),
    ],
    rows: [
      { id: 1, bankId: 1, bloodGroup: "A+", componentType: "Whole Blood", unitsAvailable: 20, collectionDate: dateOffset(0), expiryDate: dateOffset(45) },
      { id: 2, bankId: 2, bloodGroup: "B+", componentType: "Plasma", unitsAvailable: 15, collectionDate: dateOffset(0), expiryDate: dateOffset(180) },
      { id: 3, bankId: 1, bloodGroup: "O+", componentType: "Whole Blood", unitsAvailable: 26, collectionDate: dateOffset(0), expiryDate: dateOffset(60) },
    ],
  },
  blood_donation: {
    columns: [
      column("id", "ID"), column("donorId", "Donor ID"), column("bankId", "Bank ID"),
      column("donationDate", "Date"), column("bloodGroup", "Blood group"),
      column("quantity", "Quantity (ml)"), column("hemoglobinLevel", "Hemoglobin"),
      column("status", "Status"),
    ],
    rows: [
      { id: 1, donorId: 1, bankId: 1, donationDate: dateOffset(-14), bloodGroup: "A+", quantity: 250, hemoglobinLevel: 14, status: "done" },
      { id: 2, donorId: 2, bankId: 2, donationDate: dateOffset(-7), bloodGroup: "B+", quantity: 300, hemoglobinLevel: 13, status: "done" },
    ],
  },
  blood_request: {
    columns: [
      column("id", "ID"), column("recipientId", "Recipient ID"), column("hospitalId", "Hospital ID"),
      column("bloodGroup", "Blood group"), column("requestDate", "Date"),
      column("priority", "Priority"), column("status", "Status"),
    ],
    rows: [
      { id: 1, recipientId: 1, hospitalId: 1, bloodGroup: "O+", requestDate: dateOffset(0), priority: "High", status: "Pending" },
      { id: 2, recipientId: 2, hospitalId: 2, bloodGroup: "B+", requestDate: dateOffset(-1), priority: "Low", status: "Done" },
    ],
  },
  blood_transaction: {
    columns: [
      column("id", "ID"), column("requestId", "Request ID"), column("stockId", "Stock ID"),
      column("transactionDate", "Date"), column("units", "Units"),
      column("type", "Type"), column("status", "Status"),
    ],
    rows: [
      { id: 1, requestId: 1, stockId: 1, transactionDate: dateOffset(0), units: 2, type: "Issue", status: "Pending" },
      { id: 2, requestId: 2, stockId: 2, transactionDate: dateOffset(-1), units: 1, type: "Donation", status: "Completed" },
    ],
  },
  doctors: {
    columns: [
      column("id", "ID"), column("name", "Doctor"), column("specialization", "Specialization"),
      column("hospitalId", "Hospital ID"), column("phone", "Phone"), column("email", "Email"),
      column("experience", "Experience (years)"), column("licenceNumber", "Licence"),
    ],
    rows: [
      { id: 1, name: "Dr. Raj Mehta", specialization: "Hematology", hospitalId: 1, phone: "9400000001", email: "raj.seed@example.com", experience: 12, licenceNumber: "SEED-LIC-001" },
      { id: 2, name: "Dr. Sneha Kulkarni", specialization: "General", hospitalId: 2, phone: "9400000002", email: "sneha.doc.seed@example.com", experience: 8, licenceNumber: "SEED-LIC-002" },
    ],
  },
  staff: {
    columns: [
      column("id", "ID"), column("name", "Name"), column("gender", "Gender"),
      column("phone", "Phone"), column("email", "Email"), column("address", "Address"),
      column("role", "Role"), column("salary", "Salary"),
    ],
    rows: [
      { id: 1, name: "Ramesh Yadav", gender: "male", phone: "9500000001", email: "ramesh.staff.seed@example.com", address: "Mumbai", role: "Nurse", salary: 28000 },
      { id: 2, name: "Sunita Pawar", gender: "female", phone: "9500000002", email: "sunita.staff.seed@example.com", address: "Pune", role: "Technician", salary: 25000 },
    ],
  },
  blood_test: {
    columns: [
      column("id", "ID"), column("donationId", "Donation ID"), column("donorId", "Donor ID"),
      column("bloodGroup", "Blood group"), column("hivResult", "HIV"),
      column("hepatitisResult", "Hepatitis"), column("malariaResult", "Malaria"),
      column("testDate", "Test date"),
    ],
    rows: [
      { id: 1, donationId: 1, donorId: 1, bloodGroup: "A+", hivResult: "Negative", hepatitisResult: "Negative", malariaResult: "Negative", testDate: dateOffset(0) },
      { id: 2, donationId: 2, donorId: 2, bloodGroup: "B+", hivResult: "Negative", hepatitisResult: "Negative", malariaResult: "Negative", testDate: dateOffset(0) },
    ],
  },
  appointment: {
    columns: [
      column("id", "ID"), column("donorId", "Donor ID"), column("bankId", "Bank ID"),
      column("appointmentDate", "Date"), column("appointmentTime", "Time"),
      column("purpose", "Purpose"), column("status", "Status"), column("remarks", "Remarks"),
    ],
    rows: [
      { id: 1, donorId: 1, bankId: 1, appointmentDate: dateOffset(2), appointmentTime: "09:00:00", purpose: "Blood Donation", status: "Scheduled", remarks: "Bring photo ID" },
      { id: 2, donorId: 2, bankId: 2, appointmentDate: dateOffset(3), appointmentTime: "10:30:00", purpose: "Health Checkup", status: "Scheduled", remarks: null },
    ],
  },
};

function readAddedRecords() {
  if (typeof localStorage === "undefined") return {};
  const saved = localStorage.getItem(recordsStorageKey);
  if (!saved) return {};
  try {
    const records = JSON.parse(saved);
    if (!records || typeof records !== "object" || Array.isArray(records)) {
      throw new Error("Stored records must be an object.");
    }
    for (const [page, rows] of Object.entries(records)) {
      if (!seedTables[page] || !Array.isArray(rows)) {
        throw new Error(`Stored records for "${page}" are invalid.`);
      }
    }
    return records;
  } catch (error) {
    throw new Error(`Could not read local records. Clear this site's browser storage and try again. ${error.message}`);
  }
}

function getTableRows(page, addedRecords = readAddedRecords()) {
  const savedChanges = readRecordChanges();
  const deletedIds = new Set(savedChanges.deleted[page] ?? []);
  const overrides = savedChanges.overrides[page] ?? {};
  return [...seedTables[page].rows, ...(addedRecords[page] ?? [])]
    .filter((row) => !deletedIds.has(String(row.id)))
    .map((row) => ({ ...row, ...(overrides[String(row.id)] ?? {}) }));
}

function readRecordChanges() {
  if (typeof localStorage === "undefined") return { overrides: {}, deleted: {} };
  const saved = localStorage.getItem(recordChangesStorageKey);
  if (!saved) return { overrides: {}, deleted: {} };
  try {
    const changes = JSON.parse(saved);
    if (!changes || typeof changes !== "object" || Array.isArray(changes)) throw new Error("Stored record changes are invalid.");
    for (const key of ["overrides", "deleted"]) {
      if (!changes[key] || typeof changes[key] !== "object" || Array.isArray(changes[key])) {
        changes[key] = {};
      }
    }
    return changes;
  } catch (error) {
    throw new Error(`Could not read local record changes. Clear this site's browser storage and try again. ${error.message}`);
  }
}

function saveRecordChanges(changes) {
  localStorage.setItem(recordChangesStorageKey, JSON.stringify(changes));
}

function validateSeedValues(page, values) {
  const table = seedTables[page];
  if (!table) throw new Error(`Unknown seed data page: ${page}`);
  if (!values || typeof values !== "object" || Array.isArray(values)) throw new Error("Enter record values and try again.");
  const fields = getSeedFields(page);
  const allowedFields = new Set(fields.map((field) => field.key));
  const unexpected = Object.keys(values).find((key) => !allowedFields.has(key));
  if (unexpected) throw new Error(`The field "${unexpected}" cannot be changed.`);
  for (const field of fields) {
    const value = values[field.key];
    if (field.required && (value === undefined || value === null || value === "")) throw new Error(`${field.label} is required.`);
  }
  return fields;
}

function seedFieldType(key, rows) {
  const value = rows.map((row) => row[key]).find((entry) => entry !== null && entry !== undefined);
  if (typeof value === "number") return "number";
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) return "date";
  if (typeof value === "string" && /^\d{2}:\d{2}/.test(value)) return "time";
  if (key.toLowerCase().includes("email")) return "email";
  return "text";
}

export function getSeedFields(page) {
  const table = seedTables[page];
  if (!table) throw new Error(`Unknown seed data page: ${page}`);
  return table.columns.slice(1).map(({ key, label }) => ({
    key,
    label,
    type: seedFieldType(key, table.rows),
    required: table.rows.every((row) => row[key] !== null && row[key] !== undefined && row[key] !== ""),
    options: [],
  }));
}

export function addSeedRecord(page, values) {
  const table = seedTables[page];
  if (!table) throw new Error(`Unknown seed data page: ${page}`);
  const fields = validateSeedValues(page, values);

  const addedRecords = readAddedRecords();
  const idKey = table.columns[0].key;
  const nextId = getTableRows(page, addedRecords)
    .reduce((maximum, row) => Math.max(maximum, Number(row[idKey]) || 0), 0) + 1;
  const row = { [idKey]: nextId };
  for (const field of fields) {
    const value = values[field.key];
    row[field.key] = value === "" || value === undefined ? null : value;
  }
  addedRecords[page] = [...(addedRecords[page] ?? []), row];
  localStorage.setItem(recordsStorageKey, JSON.stringify(addedRecords));
  return row;
}

export function updateSeedRecord(page, id, values) {
  const rows = getTableRows(page);
  const record = rows.find((row) => String(row.id) === String(id));
  if (!record) throw new Error("That local record no longer exists.");
  const fields = validateSeedValues(page, values);
  const nextRecord = { ...record };
  for (const field of fields) {
    const value = values[field.key];
    nextRecord[field.key] = value === "" || value === undefined ? null : value;
  }

  const addedRecords = readAddedRecords();
  const addedIndex = (addedRecords[page] ?? []).findIndex((row) => String(row.id) === String(id));
  if (addedIndex >= 0) {
    addedRecords[page][addedIndex] = nextRecord;
    localStorage.setItem(recordsStorageKey, JSON.stringify(addedRecords));
  } else {
    const changes = readRecordChanges();
    changes.overrides[page] ??= {};
    changes.overrides[page][String(id)] = Object.fromEntries(fields.map((field) => [field.key, nextRecord[field.key]]));
    saveRecordChanges(changes);
  }
  return nextRecord;
}

export function deleteSeedRecord(page, id) {
  const rows = getTableRows(page);
  if (!rows.some((row) => String(row.id) === String(id))) throw new Error("That local record no longer exists.");
  const addedRecords = readAddedRecords();
  const addedIndex = (addedRecords[page] ?? []).findIndex((row) => String(row.id) === String(id));
  if (addedIndex >= 0) {
    addedRecords[page].splice(addedIndex, 1);
    localStorage.setItem(recordsStorageKey, JSON.stringify(addedRecords));
  } else {
    const changes = readRecordChanges();
    changes.deleted[page] ??= [];
    if (!changes.deleted[page].includes(String(id))) changes.deleted[page].push(String(id));
    delete changes.overrides[page]?.[String(id)];
    saveRecordChanges(changes);
  }
  return true;
}

function readAuthState() {
  const saved = localStorage.getItem(authStorageKey);
  if (!saved) return { session: null, staffAccounts: [] };
  try {
    const state = JSON.parse(saved);
    if (!Array.isArray(state.staffAccounts)) throw new Error("Invalid local staff data.");
    return state;
  } catch (error) {
    throw new Error(`Could not read local demo accounts. Clear this site's browser storage and try again. ${error.message}`);
  }
}

function saveAuthState(state) {
  localStorage.setItem(authStorageKey, JSON.stringify(state));
}

function toHex(bytes) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function fromHex(value) {
  return new Uint8Array(value.match(/.{2}/g).map((byte) => Number.parseInt(byte, 16)));
}

async function hashDemoPassword(password, salt = crypto.getRandomValues(new Uint8Array(16))) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: 120000, hash: "SHA-256" },
    key,
    256,
  );
  return { salt: toHex(salt), hash: toHex(new Uint8Array(bits)) };
}

async function verifyDemoPassword(password, saved) {
  const result = await hashDemoPassword(password, fromHex(saved.salt));
  return result.hash === saved.hash;
}

export function getSeedRecords(page, search = "") {
  const table = seedTables[page];
  if (!table) throw new Error(`Unknown seed data page: ${page}`);
  const query = search.trim().toLowerCase();
  const allRows = getTableRows(page);
  const rows = query
    ? allRows.filter((row) => Object.values(row).some((value) => String(value ?? "").toLowerCase().includes(query)))
    : allRows;
  return { columns: table.columns, rows, fields: getSeedFields(page) };
}

const ALL_BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

function getSeedStockStatus(units) {
  if (units <= 0) return "Out of Stock";
  if (units <= 5) return "Critical";
  if (units <= 14) return "Low";
  return "Healthy";
}

export function getSeedDashboard() {
  const currentDate = dateOffset(0);
  const soonDate = dateOffset(14);
  const allStock = getTableRows("blood_stock");
  const validStock = allStock.filter((row) => !row.expiryDate || row.expiryDate >= currentDate);
  const expiringStock = validStock.filter((row) => row.expiryDate && row.expiryDate <= soonDate);

  const stock = ALL_BLOOD_GROUPS.map((group) => {
    const groupAll = allStock.filter((row) => row.bloodGroup === group);
    const groupValid = validStock.filter((row) => row.bloodGroup === group);
    const groupExpiring = expiringStock.filter((row) => row.bloodGroup === group);
    const units = groupValid.reduce((sum, row) => sum + Number(row.unitsAvailable || 0), 0);
    const totalStored = groupAll.reduce((sum, row) => sum + Number(row.unitsAvailable || 0), 0);
    const expiringSoon = groupExpiring.reduce((sum, row) => sum + Number(row.unitsAvailable || 0), 0);
    const lastUpdated = groupAll
      .map((row) => row.collectionDate)
      .filter(Boolean)
      .sort()
      .at(-1) ?? null;

    return {
      group,
      bloodGroup: group,
      units,
      totalStored,
      expiringSoon,
      lastUpdated,
      status: getSeedStockStatus(units),
    };
  });

  const allDonors = getTableRows("donors");
  const donors = [...allDonors].sort((a, b) => b.id - a.id).slice(0, 12);
  const allRequests = getTableRows("blood_request");
  const allDonations = getTableRows("blood_donation");

  const monthMap = new Map();
  allDonations.forEach((d) => {
    if (!d.donationDate) return;
    const month = String(d.donationDate).slice(0, 7);
    const existing = monthMap.get(month) ?? { month, donations: 0, volumeMl: 0 };
    existing.donations += 1;
    existing.volumeMl += Number(d.quantity || 0);
    monthMap.set(month, existing);
  });

  const statusMap = new Map();
  allRequests.forEach((r) => {
    const status = r.status || "Pending";
    statusMap.set(status, (statusMap.get(status) ?? 0) + 1);
  });

  const recentActivity = [
    ...donors.slice(0, 3).map((d) => ({
      id: `donor-${d.id}`,
      type: "donor",
      title: `Donor registered: ${d.name}`,
      meta: `${d.bloodGroup} · ${d.city}`,
      date: null,
    })),
    ...[...allDonations].sort((a, b) => b.id - a.id).slice(0, 3).map((d) => ({
      id: `donation-${d.id}`,
      type: "donation",
      title: `Donation #${d.id} (${d.bloodGroup})`,
      meta: `Status: ${d.status ?? "Recorded"}`,
      date: d.donationDate ?? null,
    })),
    ...[...allRequests].sort((a, b) => b.id - a.id).slice(0, 3).map((r) => ({
      id: `request-${r.id}`,
      type: "request",
      title: `Request #${r.id} (${r.bloodGroup})`,
      meta: `${r.priority ?? "Normal"} · ${r.status ?? "Pending"}`,
      date: r.requestDate ?? null,
    })),
  ].slice(0, 8);

  return {
    stats: {
      donors: allDonors.length,
      banks: getTableRows("blood_banks").length,
      units: validStock.reduce((total, row) => total + Number(row.unitsAvailable), 0),
      requests: allRequests.length,
      pendingRequests: allRequests.filter((r) => String(r.status).toLowerCase() === "pending").length,
      completedDonations: allDonations.filter((d) => ["done", "completed"].includes(String(d.status).toLowerCase())).length,
      expiringUnits: expiringStock.reduce((total, row) => total + Number(row.unitsAvailable), 0),
      criticalGroups: stock.filter((item) => item.units <= 5).length,
    },
    stock,
    recentDonors: donors,
    analytics: {
      monthlyDonations: Array.from(monthMap.values()).sort((a, b) => a.month.localeCompare(b.month)),
      requestsByStatus: Array.from(statusMap, ([status, count]) => ({ status, count })),
      recentActivity,
    },
  };
}

export function getSeedSession() {
  return readAuthState().session;
}

export async function loginSeedUser(username, password, adminCredentials) {
  const normalizedUsername = username.trim().toLowerCase();
  const state = readAuthState();
  let user;
  if (normalizedUsername === adminCredentials.username.trim().toLowerCase()) {
    if (password !== adminCredentials.password) throw new Error("Invalid username or password.");
    user = { id: "seed-admin", fullName: "LifeLine Administrator", username: adminCredentials.username, role: "admin" };
  } else {
    const account = state.staffAccounts.find((entry) => entry.username.toLowerCase() === normalizedUsername);
    if (!account || !(await verifyDemoPassword(password, account.password))) {
      throw new Error("Invalid username or password.");
    }
    if (account.status === "pending") throw new Error("Your staff account is waiting for administrator approval.");
    if (account.status !== "active") throw new Error("This staff account is not active.");
    user = { id: account.id, fullName: account.fullName, username: account.username, role: "staff" };
  }
  state.session = user;
  saveAuthState(state);
  return user;
}

export async function registerSeedStaff({ fullName, username, password }, adminCredentials) {
  const state = readAuthState();
  const normalizedUsername = username.trim().toLowerCase();
  const exists = normalizedUsername === adminCredentials.username.trim().toLowerCase()
    || state.staffAccounts.some((account) => account.username.toLowerCase() === normalizedUsername);
  if (exists) throw new Error("That username is already in use.");

  const passwordHash = await hashDemoPassword(password);
  state.staffAccounts.push({
    id: crypto.randomUUID(),
    fullName: fullName.trim(),
    username: username.trim(),
    password: passwordHash,
    status: "pending",
  });
  saveAuthState(state);
  return "Your request was saved in this browser and is waiting for administrator approval.";
}

export function getPendingSeedStaff() {
  return readAuthState().staffAccounts
    .filter((account) => account.status === "pending")
    .map(({ id, fullName, username }) => ({ id, fullName, username }));
}

export function updateSeedStaffStatus(id, status) {
  if (!["active", "rejected"].includes(status)) throw new Error("Invalid staff account status.");
  const state = readAuthState();
  const account = state.staffAccounts.find((entry) => entry.id === id);
  if (!account || account.status !== "pending") throw new Error("That staff request is no longer pending.");
  account.status = status;
  saveAuthState(state);
  return status === "active" ? "Staff account approved." : "Staff account rejected.";
}

export function logoutSeedUser() {
  const state = readAuthState();
  state.session = null;
  saveAuthState(state);
}
