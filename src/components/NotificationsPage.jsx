import React, { memo, useMemo } from "react";
import { deriveOperationalAlerts } from "../utils/operational-alerts.js";

function NotificationsPage({ dashboardData, dashboardLoading, onNavigate }) {
  const alerts = useMemo(() => deriveOperationalAlerts(dashboardData), [dashboardData]);
  const recentActivity = dashboardData?.analytics?.recentActivity ?? [];

  return (
    <section className="page active">
      <div className="page-heading">
        <div>
          <p className="eyebrow">OPERATIONAL ALERTS</p>
          <h1>Notifications</h1>
          <p className="muted">Active inventory warnings, expiring units, and recent system activity.</p>
        </div>
        <div className="page-heading-actions">
          <button type="button" className="secondary-btn page-back-button" onClick={() => onNavigate("dashboard")}>
            <span aria-hidden="true">←</span> Back to dashboard
          </button>
        </div>
      </div>

      <article className="panel ll-surface-card ll-alerts-panel">
        <div className="panel-heading">
          <div>
            <h3>Active Threshold Alerts</h3>
            <p className="muted">Derived from current stock levels, 14-day expiry window, and pending requests</p>
          </div>
          <span className="tag">{alerts.length} Active</span>
        </div>

        {dashboardLoading ? (
          <div className="ll-alerts-skeleton">
            <div className="ll-skeleton ll-skeleton-row" />
            <div className="ll-skeleton ll-skeleton-row" />
          </div>
        ) : alerts.length === 0 ? (
          <div className="ll-alert-empty">
            <span aria-hidden="true">✓</span>
            <span>No active alerts. All blood groups and requests are within normal thresholds.</span>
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

      <article className="panel ll-surface-card">
        <div className="panel-heading">
          <div>
            <h3>Recent Activity Log</h3>
            <p className="muted">Latest donor registrations, donations, and blood requests</p>
          </div>
          <span className="tag">Feed</span>
        </div>
        {recentActivity.length === 0 ? (
          <p className="empty-note">No recent activity recorded yet.</p>
        ) : (
          <ul className="ll-activity-timeline">
            {recentActivity.map((entry) => (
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
    </section>
  );
}

export default memo(NotificationsPage);
