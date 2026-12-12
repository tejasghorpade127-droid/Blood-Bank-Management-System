import assert from "node:assert/strict";
import test from "node:test";
import { deriveOperationalAlerts } from "./operational-alerts.js";

test("deriveOperationalAlerts flags out-of-stock, critical, expiring, and pending requests", () => {
  const alerts = deriveOperationalAlerts({
    stats: { expiringUnits: 6, pendingRequests: 2 },
    stock: [
      { bloodGroup: "O-", units: 0, expiringSoon: 0 },
      { bloodGroup: "AB-", units: 3, expiringSoon: 2 },
      { bloodGroup: "A+", units: 24, expiringSoon: 4 },
    ],
    analytics: {
      recentActivity: [
        { id: "req-1", type: "request", title: "Request #1 (O-)", meta: "Urgent · Pending" },
      ],
    },
  });

  assert.equal(alerts.length, 4);
  assert.deepEqual(alerts.map((a) => a.id), [
    "out-of-stock",
    "critical-low",
    "expiring-soon",
    "urgent-requests",
  ]);
});

test("deriveOperationalAlerts returns empty array when all thresholds are nominal", () => {
  const alerts = deriveOperationalAlerts({
    stats: { expiringUnits: 0, pendingRequests: 0 },
    stock: [{ bloodGroup: "O+", units: 18, expiringSoon: 0 }],
    analytics: { recentActivity: [] },
  });

  assert.deepEqual(alerts, []);
});
