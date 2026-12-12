/**
 * Derives operational priority alerts from live/seed dashboard data
 * without duplicating metric logic or triggering extra API requests.
 */
export function deriveOperationalAlerts(dashboardData) {
  if (!dashboardData) return [];

  const alerts = [];
  const stock = dashboardData.stock ?? [];
  const stats = dashboardData.stats ?? {};
  const recentActivity = dashboardData.analytics?.recentActivity ?? [];

  const outOfStockGroups = stock.filter((item) => Number(item.units) <= 0).map((item) => item.bloodGroup);
  if (outOfStockGroups.length > 0) {
    alerts.push({
      id: "out-of-stock",
      severity: "critical",
      title: `Out of Stock: ${outOfStockGroups.join(", ")}`,
      description: `${outOfStockGroups.length} blood group${outOfStockGroups.length > 1 ? "s have" : " has"} 0 available non-expired units.`,
      actionLabel: "Replenish Inventory",
      target: "blood_stock",
    });
  }

  const criticalLowGroups = stock.filter((item) => {
    const u = Number(item.units);
    return u > 0 && u <= 5;
  });
  if (criticalLowGroups.length > 0) {
    alerts.push({
      id: "critical-low",
      severity: "warning",
      title: `Critically Low Stock (${criticalLowGroups.map((g) => `${g.bloodGroup}: ${g.units}u`).join(", ")})`,
      description: "Stock is at or below the 5-unit critical threshold.",
      actionLabel: "Review Stock",
      target: "blood_stock",
    });
  }

  const expiringGroups = stock.filter((item) => Number(item.expiringSoon) > 0);
  if (expiringGroups.length > 0 || Number(stats.expiringUnits) > 0) {
    const totalExpiring = Number(stats.expiringUnits) || expiringGroups.reduce((s, g) => s + Number(g.expiringSoon || 0), 0);
    alerts.push({
      id: "expiring-soon",
      severity: "warning",
      title: `${totalExpiring} Unit${totalExpiring === 1 ? "" : "s"} Expiring Within 14 Days`,
      description: expiringGroups.length > 0
        ? `Affected groups: ${expiringGroups.map((g) => `${g.bloodGroup} (${g.expiringSoon}u)`).join(", ")}.`
        : "Review inventory batches approaching expiry.",
      actionLabel: "Inspect Expiry",
      target: "blood_stock",
    });
  }

  const urgentPending = recentActivity.filter(
    (item) => item.type === "request" && /urgent|high/i.test(item.meta || "") && /pending/i.test(item.meta || ""),
  );
  if (urgentPending.length > 0) {
    alerts.push({
      id: "urgent-requests",
      severity: "critical",
      title: `${urgentPending.length} Urgent Pending Blood Request${urgentPending.length > 1 ? "s" : ""}`,
      description: urgentPending.map((r) => r.title).join(" · "),
      actionLabel: "Fulfill Requests",
      target: "blood_request",
    });
  } else if (Number(stats.pendingRequests) > 0) {
    alerts.push({
      id: "pending-requests",
      severity: "info",
      title: `${stats.pendingRequests} Pending Blood Request${Number(stats.pendingRequests) > 1 ? "s" : ""}`,
      description: "Hospital and recipient requests awaiting review or fulfillment.",
      actionLabel: "Open Requests",
      target: "blood_request",
    });
  }

  return alerts;
}
