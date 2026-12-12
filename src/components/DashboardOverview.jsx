import React, { memo, useMemo, useState } from "react";
import BloodInventoryGrid from "./BloodInventoryGrid.jsx";
import DashboardCharts from "./DashboardCharts.jsx";
import { RecordDetailDrawer } from "./SlidingPanels.jsx";
import { deriveOperationalAlerts } from "../utils/operational-alerts.js";

const SUMMARY_CARDS = [
  { key: "donors", label: "Total Donors", note: "Registered donor records", icon: "♡", accent: "rose", target: "donors" },
  { key: "units", label: "Available Units", note: "Non-expired inventory", icon: "▤", accent: "champagne", target: "blood_stock" },
  { key: "pendingRequests", label: "Pending Requests", note: "Awaiting fulfillment", icon: "⇧", accent: "pink", target: "blood_request" },
  { key: "completedDonations", label: "Completed Donations", note: "Processed collections", icon: "♥", accent: "rose", target: "blood_donation" },
  { key: "criticalGroups", label: "Critical Groups", note: "Groups at ≤5 units", icon: "⚠", accent: "alert", target: "blood_stock" },
  { key: "expiringUnits", label: "Expiring Soon", note: "Units expiring ≤14 days", icon: "◷", accent: "pink", target: "blood_stock" },
];

const QUICK_ACTIONS = [
  { label: "Register Donor", icon: "♡", page: "donors" },
  { label: "Add Inventory", icon: "▤", page: "blood_stock" },
  { label: "Create Blood Request", icon: "⇧", page: "blood_request" },
  { label: "Record Donation", icon: "♥", page: "blood_donation" },
  { label: "View Reports", icon: "◔", page: "reports" },
];

function DashboardOverview({
  onNavigate,
  dashboardData,
  dashboardLoading,
  dashboardError,
  seedMode,
  user,
}) {
  const [selectedStockGroup, setSelectedStockGroup] = useState(null);

  const firstName = user?.fullName?.trim().split(/\s+/)[0] || "there";
  const greetingName = user?.role === "admin" ? "ADMINISTRATOR" : firstName.toUpperCase();
  const formattedDate = useMemo(
    () => new Intl.DateTimeFormat(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" }).format(new Date()),
    [],
  );

  const alerts = useMemo(() => deriveOperationalAlerts(dashboardData), [dashboardData]);
  const activityList = dashboardData?.analytics?.recentActivity ?? [];
  const statsData = dashboardData?.stats ?? {};

  const overviewSummary = dashboardLoading
    ? "Refreshing donor, inventory, and request metrics…"
    : dashboardData
      ? `${Number(statsData.donors ?? 0).toLocaleString()} donors · ${Number(statsData.banks ?? 0).toLocaleString()} blood banks · ${Number(statsData.pendingRequests ?? 0).toLocaleString()} pending requests`
      : "Monitor donor registrations, available inventory, and blood requests in one place.";

  return (
    <section className="page active dashboard-page">
      {/* Section 1: Operational Header */}
      <div className="dashboard-hero">
        <div className="dashboard-hero-copy">
          <p className="dashboard-kicker">WELCOME BACK, {greetingName}</p>
          <h1>
            Care in motion. <span>Clarity at a glance.</span>
          </h1>
          <p>Coordinate donors, blood inventory, and care requests from one connected workspace.</p>
          <div className="dashboard-hero-meta">
            <span className="system-pill">
              <i aria-hidden="true" />
              {seedMode ? "Offline workspace" : "Connected workspace"}
            </span>
            <span className="dashboard-date">{formattedDate}</span>
            <button
              type="button"
              className="dashboard-alert-pill"
              onClick={() => onNavigate("notifications")}
            >
              <span aria-hidden="true">🔔</span>
              <span>{alerts.length > 0 ? `${alerts.length} Active Alert${alerts.length > 1 ? "s" : ""}` : "All Clear"}</span>
            </button>
          </div>
        </div>

        <div className="dashboard-inventory-card">
          <span className="inventory-card-icon" aria-hidden="true">✚</span>
          <span className="inventory-card-label">AVAILABLE UNITS</span>
          <strong>{dashboardLoading ? "…" : Number(statsData.units ?? 0).toLocaleString()}</strong>
          <small>
            {statsData.criticalGroups
              ? `${statsData.criticalGroups} critical group${statsData.criticalGroups > 1 ? "s" : ""}`
              : "Non-expired inventory"}
          </small>
          <button type="button" onClick={() => onNavigate("blood_stock")}>
            Manage stock <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>

      {dashboardError && (
        <p className="data-error" role="alert">
          {dashboardError}
        </p>
      )}

      {/* Section 2: Operational Summary (6 unified cards) */}
      <div className="dashboard-section-heading">
        <div>
          <p className="dashboard-section-eyebrow">OPERATIONAL SUMMARY</p>
          <h2>Operations at a glance</h2>
          <p>{overviewSummary}</p>
        </div>
        <span className="dashboard-groups-chip">
          <span aria-hidden="true">✚</span>
          {dashboardLoading ? "Updating inventory" : `${dashboardData?.stock?.length ?? 8} blood groups tracked`}
        </span>
      </div>

      <div className="stats-grid ll-stats-grid-6" aria-busy={dashboardLoading}>
        {SUMMARY_CARDS.map((card) => {
          const rawValue = statsData[card.key];
          const displayValue = rawValue !== undefined && rawValue !== null ? Number(rawValue).toLocaleString() : "—";
          const hasAlert =
            (card.key === "criticalGroups" && Number(rawValue ?? 0) > 0) ||
            (card.key === "expiringUnits" && Number(rawValue ?? 0) > 0);

          return (
            <button
              className={`stat-card ll-summary-card ll-summary-card--${card.accent}${hasAlert ? " is-elevated-alert" : ""}`}
              key={card.key}
              type="button"
              onClick={() => onNavigate(card.target)}
              aria-label={`Open ${card.label.toLowerCase()} records`}
            >
              <div className="stat-top">
                <span className="ll-summary-label">{card.label}</span>
                <span className="stat-icon ll-summary-icon" aria-hidden="true">
                  {card.icon}
                </span>
              </div>
              {dashboardLoading ? (
                <div className="ll-skeleton ll-skeleton-value" aria-hidden="true" />
              ) : (
                <h2 className="ll-summary-value">{displayValue}</h2>
              )}
              <div className="ll-summary-footer">
                <small className={hasAlert ? "ll-stat-warn" : ""}>{card.note}</small>
                <span className="ll-summary-arrow" aria-hidden="true">→</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Section 3: Priority Alerts */}
      <article className="panel ll-surface-card ll-alerts-panel">
        <div className="panel-heading">
          <div>
            <h3>Priority Alerts</h3>
            <p className="muted">Stock thresholds, expiry windows, and urgent care requests</p>
          </div>
          <button type="button" className="text-button" onClick={() => onNavigate("notifications")}>
            View all notifications →
          </button>
        </div>

        {dashboardLoading ? (
          <div className="ll-alerts-skeleton">
            <div className="ll-skeleton ll-skeleton-row" />
            <div className="ll-skeleton ll-skeleton-row" />
          </div>
        ) : alerts.length === 0 ? (
          <div className="ll-alert-empty">
            <span aria-hidden="true">✓</span>
            <span>All blood stock levels, expiry windows, and pending requests are within normal thresholds.</span>
          </div>
        ) : (
          <div className="ll-alerts-grid">
            {alerts.map((alert) => (
              <div key={alert.id} className={`ll-alert-card ll-alert-card--${alert.severity}`}>
                <div className="ll-alert-body">
                  <span className="ll-alert-badge">{alert.severity}</span>
                  <strong>{alert.title}</strong>
                  <p>{alert.description}</p>
                </div>
                <button
                  type="button"
                  className="ll-inv-btn ll-inv-btn--primary"
                  onClick={() => onNavigate(alert.target)}
                >
                  {alert.actionLabel}
                </button>
              </div>
            ))}
          </div>
        )}
      </article>

      {/* Section 4: Blood Group Inventory */}
      <article className="panel ll-surface-card ll-inventory-section">
        <div className="panel-heading">
          <div>
            <h3>Blood Group Inventory</h3>
            <p className="muted">All 8 blood groups with real-time availability, expiry alerts, and status thresholds</p>
          </div>
          <button type="button" className="text-button" onClick={() => onNavigate("blood_stock")}>
            Manage all stock →
          </button>
        </div>
        <BloodInventoryGrid
          stock={dashboardData?.stock ?? []}
          loading={dashboardLoading}
          onInspectGroup={setSelectedStockGroup}
          onManageInventory={() => onNavigate("blood_stock")}
        />
      </article>

      {/* Section 5: Inventory, Donation & Request Analytics */}
      <DashboardCharts
        stock={dashboardData?.stock ?? []}
        monthlyDonations={dashboardData?.analytics?.monthlyDonations ?? []}
        requestsByStatus={dashboardData?.analytics?.requestsByStatus ?? []}
        loading={dashboardLoading}
      />

      {/* Section 6 & 7: Quick Actions & Recent Activity */}
      <div className="content-grid">
        <article className="panel ll-surface-card">
          <div className="panel-heading">
            <div>
              <h3>Quick Actions</h3>
              <p className="muted">Jump directly to common operational workflows</p>
            </div>
          </div>
          <div className="quick-actions">
            {QUICK_ACTIONS.map((action) => (
              <button key={action.page} type="button" onClick={() => onNavigate(action.page)}>
                <span className="quick-action-icon" aria-hidden="true">
                  {action.icon}
                </span>
                <span>{action.label}</span>
                <span className="quick-action-arrow" aria-hidden="true">↗</span>
              </button>
            ))}
          </div>
        </article>

        <article className="panel ll-surface-card">
          <div className="panel-heading">
            <div>
              <h3>Recent Activity</h3>
              <p className="muted">Latest recorded donors, donations, and blood requests</p>
            </div>
            <span className="tag">Timeline</span>
          </div>
          {dashboardLoading ? (
            <div className="ll-alerts-skeleton">
              <div className="ll-skeleton ll-skeleton-row" />
              <div className="ll-skeleton ll-skeleton-row" />
              <div className="ll-skeleton ll-skeleton-row" />
            </div>
          ) : activityList.length === 0 ? (
            <p className="empty-note">No recent activity recorded yet.</p>
          ) : (
            <ul className="ll-activity-timeline">
              {activityList.map((entry) => (
                <li className="ll-activity-item" key={entry.id}>
                  <span className={`ll-activity-dot ll-activity-dot--${entry.type}`} aria-hidden="true" />
                  <div className="ll-activity-content">
                    <strong>{entry.title}</strong>
                    <small>
                      {entry.meta}
                      {entry.date ? ` · ${entry.date}` : ""}
                    </small>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </article>
      </div>

      <p className="footnote">
        {seedMode
          ? "Sample records are bundled locally for offline use."
          : "Live records from the Blood Bank Management System database."}
      </p>

      <RecordDetailDrawer
        open={Boolean(selectedStockGroup)}
        eyebrow="BLOOD GROUP INVENTORY"
        title={selectedStockGroup ? `Group ${selectedStockGroup.bloodGroup}` : "Inventory"}
        fields={
          selectedStockGroup
            ? [
                { label: "Availability Status", value: selectedStockGroup.status },
                { label: "Available Units (Non-Expired)", value: `${selectedStockGroup.units} units` },
                { label: "Total Stored Units", value: `${selectedStockGroup.totalStored ?? selectedStockGroup.units} units` },
                { label: "Expiring Within 14 Days", value: `${selectedStockGroup.expiringSoon ?? 0} units` },
                { label: "Last Collection Date", value: selectedStockGroup.lastUpdated ?? "No stock recorded" },
              ]
            : []
        }
        onClose={() => setSelectedStockGroup(null)}
        footerActions={
          <button
            className="primary-btn"
            type="button"
            onClick={() => {
              setSelectedStockGroup(null);
              onNavigate("blood_stock");
            }}
          >
            Update Blood Stock
          </button>
        }
      />
    </section>
  );
}

export default memo(DashboardOverview);
