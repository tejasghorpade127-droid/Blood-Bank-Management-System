import React, { memo, useMemo } from "react";
import DashboardCharts from "./DashboardCharts.jsx";

function exportReportCsv(filename, headers, rows) {
  const escape = (val) => {
    const s = String(val ?? "");
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [headers.map(escape).join(","), ...rows.map((r) => r.map(escape).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function ReportsPage({ dashboardData, dashboardLoading, onNavigate, onNotify }) {
  const stats = dashboardData?.stats ?? {};
  const stock = dashboardData?.stock ?? [];
  const monthlyDonations = dashboardData?.analytics?.monthlyDonations ?? [];
  const requestsByStatus = dashboardData?.analytics?.requestsByStatus ?? [];

  const totalStored = useMemo(
    () => stock.reduce((sum, item) => sum + Number(item.totalStored ?? item.units ?? 0), 0),
    [stock],
  );
  const totalDonationsVolume = useMemo(
    () => monthlyDonations.reduce((sum, item) => sum + Number(item.volumeMl ?? 0), 0),
    [monthlyDonations],
  );

  function handleExportInventory() {
    exportReportCsv(
      "lifeline-inventory-report.csv",
      ["Blood Group", "Available Units", "Total Stored", "Expiring Within 14 Days", "Status", "Last Updated"],
      stock.map((item) => [
        item.bloodGroup,
        item.units,
        item.totalStored ?? item.units,
        item.expiringSoon ?? 0,
        item.status,
        item.lastUpdated ?? "N/A",
      ]),
    );
    onNotify?.("Inventory report exported as CSV.");
  }

  function handleExportTrends() {
    exportReportCsv(
      "lifeline-monthly-donations-report.csv",
      ["Month", "Donations Count", "Volume (ml)"],
      monthlyDonations.map((item) => [item.month, item.donations, item.volumeMl ?? 0]),
    );
    onNotify?.("Monthly donations report exported as CSV.");
  }

  return (
    <section className="page active">
      <div className="page-heading">
        <div>
          <p className="eyebrow">ANALYTICS &amp; EXPORTS</p>
          <h1>Reports &amp; Analytics</h1>
          <p className="muted">Operational inventory statistics, donation trends, and request breakdowns.</p>
        </div>
        <div className="page-heading-actions">
          <button type="button" className="secondary-btn page-back-button" onClick={() => onNavigate("dashboard")}>
            <span aria-hidden="true">←</span> Back to dashboard
          </button>
          <button type="button" className="secondary-btn" onClick={handleExportTrends} disabled={monthlyDonations.length === 0}>
            Export Donations CSV
          </button>
          <button type="button" className="primary-btn" onClick={handleExportInventory} disabled={stock.length === 0}>
            Export Inventory CSV
          </button>
        </div>
      </div>

      <div className="ll-report-kpis">
        <div className="panel ll-surface-card ll-report-kpi">
          <span>Registered Donors</span>
          <strong>{dashboardLoading ? "…" : Number(stats.donors ?? 0).toLocaleString()}</strong>
        </div>
        <div className="panel ll-surface-card ll-report-kpi">
          <span>Available / Stored Units</span>
          <strong>
            {dashboardLoading ? "…" : `${Number(stats.units ?? 0).toLocaleString()} / ${totalStored.toLocaleString()}`}
          </strong>
        </div>
        <div className="panel ll-surface-card ll-report-kpi">
          <span>Total Requests</span>
          <strong>{dashboardLoading ? "…" : Number(stats.requests ?? 0).toLocaleString()}</strong>
        </div>
        <div className="panel ll-surface-card ll-report-kpi">
          <span>Tracked Donation Volume</span>
          <strong>{dashboardLoading ? "…" : `${totalDonationsVolume.toLocaleString()} ml`}</strong>
        </div>
      </div>

      <DashboardCharts
        stock={stock}
        monthlyDonations={monthlyDonations}
        requestsByStatus={requestsByStatus}
        loading={dashboardLoading}
      />

      <article className="panel ll-surface-card">
        <div className="panel-heading">
          <div>
            <h3>Blood Group Inventory Summary</h3>
            <p className="muted">Current stock availability, expiry exposure, and threshold status</p>
          </div>
          <button type="button" className="text-button" onClick={() => onNavigate("blood_stock")}>
            Open Blood Inventory →
          </button>
        </div>
        <div className="table-wrap">
          <table className="ll-data-table">
            <thead>
              <tr>
                <th>BLOOD GROUP</th>
                <th>AVAILABLE</th>
                <th>STORED</th>
                <th>EXPIRING ≤14D</th>
                <th>STATUS</th>
                <th>LAST UPDATED</th>
              </tr>
            </thead>
            <tbody>
              {stock.map((item) => (
                <tr key={item.bloodGroup}>
                  <td data-label="Blood Group"><strong>{item.bloodGroup}</strong></td>
                  <td data-label="Available">{item.units} units</td>
                  <td data-label="Stored">{item.totalStored ?? item.units} units</td>
                  <td data-label="Expiring ≤14d">{item.expiringSoon ?? 0} units</td>
                  <td data-label="Status">
                    <span className={`ll-badge ${item.units <= 5 ? "ll-badge--danger" : item.units <= 14 ? "ll-badge--warning" : "ll-badge--positive"}`}>
                      {item.status}
                    </span>
                  </td>
                  <td data-label="Last Updated">{item.lastUpdated ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>
    </section>
  );
}

export default memo(ReportsPage);
