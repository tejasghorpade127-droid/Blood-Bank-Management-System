import assert from "node:assert/strict";
import test from "node:test";
import {
  addSeedRecord,
  deleteSeedRecord,
  getPendingSeedStaff,
  getSeedDashboard,
  getSeedRecords,
  getSeedSession,
  loginSeedUser,
  logoutSeedUser,
  registerSeedStaff,
  seedTables,
  updateSeedRecord,
  updateSeedStaffStatus,
} from "./seed-data.js";

test("offline records cover every management page and support filtering", () => {
  const expectedPages = [
    "donors", "recipients", "hospitals", "blood_banks", "blood_stock",
    "blood_donation", "blood_request", "blood_transaction", "doctors",
    "staff", "blood_test", "appointment",
  ];
  assert.deepEqual(Object.keys(seedTables), expectedPages);
  assert.equal(getSeedRecords("donors", "rohi").rows.length, 1);
  assert.equal(getSeedRecords("donors", "not a donor").rows.length, 0);
});

test("offline dashboard totals derive from the seeded tables", () => {
  const dashboard = getSeedDashboard();
  assert.equal(dashboard.stats.donors, seedTables.donors.rows.length);
  assert.equal(dashboard.stats.banks, seedTables.blood_banks.rows.length);
  assert.equal(dashboard.stats.requests, seedTables.blood_request.rows.length);
  assert.equal(dashboard.stats.units, 61);
  assert.equal(dashboard.recentDonors.length, 3);
});

test("offline administrator records persist locally and update the dashboard", () => {
  const previousStorage = globalThis.localStorage;
  const storage = new Map();
  globalThis.localStorage = {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
  };

  try {
    const originalCount = getSeedRecords("donors").rows.length;
    const added = addSeedRecord("donors", {
      name: "Rina Shah",
      age: "31",
      bloodGroup: "O-",
      phone: "9000000099",
      city: "Nashik",
      email: "rina.seed@example.com",
    });

    assert.equal(added.id, 4);
    assert.equal(getSeedRecords("donors").rows.length, originalCount + 1);
    assert.equal(getSeedRecords("donors", "rina").rows.length, 1);
    assert.equal(getSeedDashboard().stats.donors, originalCount + 1);
    assert.equal(seedTables.donors.rows.length, originalCount);
  } finally {
    if (previousStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previousStorage;
  }
});

test("offline seed mode supports editing and deleting seed and user-added records", () => {
  const previousStorage = globalThis.localStorage;
  const storage = new Map();
  globalThis.localStorage = {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
  };

  try {
    const originalCount = getSeedRecords("donors").rows.length;
    updateSeedRecord("donors", 1, {
      name: "Rohi Updated",
      age: "23",
      bloodGroup: "A+",
      phone: "9000000001",
      city: "Mumbai",
      email: "rohi.seed@example.com",
    });
    assert.equal(getSeedRecords("donors", "rohi updated").rows[0].id, 1);

    deleteSeedRecord("donors", 2);
    assert.equal(getSeedRecords("donors").rows.some((row) => row.id === 2), false);

    const added = addSeedRecord("donors", {
      name: "Added Donor",
      age: "30",
      bloodGroup: "O-",
      phone: "9000000088",
      city: "Nashik",
      email: "added.seed@example.com",
    });
    updateSeedRecord("donors", added.id, {
      name: "Updated Added Donor",
      age: "31",
      bloodGroup: "O-",
      phone: "9000000088",
      city: "Nashik",
      email: "added.seed@example.com",
    });
    assert.equal(getSeedRecords("donors", "updated added").rows.length, 1);
    deleteSeedRecord("donors", added.id);
    assert.equal(getSeedRecords("donors").rows.length, originalCount - 1);
  } finally {
    if (previousStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previousStorage;
  }
});

test("offline staff accounts require approval and persist only a password hash", async () => {
  const previousStorage = globalThis.localStorage;
  const storage = new Map();
  globalThis.localStorage = {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
  };
  const adminCredentials = { username: "TT1", password: "admin-demo" };

  try {
    await registerSeedStaff(
      { fullName: "Demo Staff", username: "demo-staff", password: "staff-password-123" },
      adminCredentials,
    );
    assert.equal(getPendingSeedStaff().length, 1);
    await assert.rejects(
      loginSeedUser("demo-staff", "staff-password-123", adminCredentials),
      /waiting for administrator approval/,
    );

    const [request] = getPendingSeedStaff();
    assert.equal(updateSeedStaffStatus(request.id, "active"), "Staff account approved.");
    const user = await loginSeedUser("demo-staff", "staff-password-123", adminCredentials);
    assert.equal(user.role, "staff");
    assert.equal(getSeedSession().username, "demo-staff");

    const savedState = JSON.parse(storage.get("lifeline-seed-auth-v1"));
    assert.deepEqual(Object.keys(savedState.staffAccounts[0].password).sort(), ["hash", "salt"]);
    assert.notEqual(savedState.staffAccounts[0].password.hash, "staff-password-123");
    logoutSeedUser();
    assert.equal(getSeedSession(), null);
  } finally {
    if (previousStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previousStorage;
  }
});
