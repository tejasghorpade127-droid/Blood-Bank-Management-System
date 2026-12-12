import React, { memo } from "react";

const STATUS_CLASS = {
  "Healthy": "ll-status-badge--healthy",
  "Low": "ll-status-badge--low",
  "Critical": "ll-status-badge--critical",
  "Out of Stock": "ll-status-badge--empty",
};

/**
 * 8-group blood inventory grid (A+, A-, B+, B-, AB+, AB-, O+, O-)
 * showing real available units, stored totals, expiry warnings, and quick actions.
 */
function BloodInventoryGrid({
  stock = [],
  loading = false,
  onInspectGroup,
  onManageInventory,
}) {
  const maxUnits = Math.max(20, ...stock.map((item) => Number(item.units) || 0));

  if (loading) {
    return <p className="empty-note">Loading blood group inventory…</p>;
  }

  return (
    <div className="ll-inventory-grid">
      {stock.map((item) => {
        const group = item.group ?? item.bloodGroup;
        const units = Number(item.units ?? 0);
        const totalStored = Number(item.totalStored ?? units);
        const expiringSoon = Number(item.expiringSoon ?? 0);
        const status = item.status ?? (units <= 0 ? "Out of Stock" : units <= 5 ? "Critical" : units <= 14 ? "Low" : "Healthy");
        const pct = units <= 0 ? 0 : Math.min(100, Math.max(6, Math.round((units / maxUnits) * 100)));

        return (
          <article className="ll-inv-card ll-glass-panel" key={group}>
            <div className="ll-inv-card-top">
              <span className="ll-inv-group-badge">
                <span className="ll-inv-drop" aria-hidden="true">🩸</span>
                {group}
              </span>
              <span className={`ll-status-badge ${STATUS_CLASS[status] ?? "ll-status-badge--healthy"}`}>
                {status}
              </span>
            </div>

            <div className="ll-inv-metrics">
              <div>
                <strong className="ll-inv-units">{units}</strong>
                <span className="ll-inv-unit-label">available units</span>
              </div>
              <div className="ll-inv-stored">
                <span>Stored</span>
                <b>{totalStored}</b>
              </div>
            </div>

            <div className="ll-inv-progress-track" aria-hidden="true">
              <div
                className={`ll-inv-progress-fill ${STATUS_CLASS[status] ?? ""}`}
                style={{ width: `${pct}%` }}
              />
            </div>

            <div className="ll-inv-meta">
              <span>{item.lastUpdated ? `Updated ${item.lastUpdated}` : "No recent stock"}</span>
              {expiringSoon > 0 && (
                <span className="ll-inv-expiry-warn">{expiringSoon} expiring ≤14d</span>
              )}
            </div>

            <div className="ll-inv-actions">
              <button
                type="button"
                className="ll-inv-btn"
                onClick={() => onInspectGroup?.(item)}
              >
                Details
              </button>
              <button
                type="button"
                className="ll-inv-btn ll-inv-btn--primary"
                onClick={() => onManageInventory?.(group)}
              >
                Manage
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
}

export default memo(BloodInventoryGrid);
