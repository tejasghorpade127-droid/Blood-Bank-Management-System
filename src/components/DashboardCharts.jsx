import React, { memo, useMemo } from "react";

const SLICE_COLORS = [
  "#B98278", // Rose Gold
  "#C98F9F", // Dusty Pink
  "#E8C8BD", // Champagne
  "#8D4B5D", // Wine Rose
  "#EBD5D7", // Soft Blush
  "#732F46", // Deep Burgundy Rose
  "#D4A59A", // Warm Rose
  "#5D253A", // Plum Wine
];

const REQUEST_STATUS_COLORS = {
  pending: "#C98F9F",
  approved: "#B98278",
  done: "#E8C8BD",
  completed: "#E8C8BD",
  rejected: "#8D4B5D",
  cancelled: "#8D4B5D",
};

/**
 * Operational blood bank analytics derived directly from backend/seed data:
 * 1. Blood group distribution (Donut)
 * 2. Inventory by blood group (Horizontal Bar)
 * 3. Monthly donations (Line / Area trend)
 * 4. Blood requests by status (Segmented Bar)
 */
function DashboardCharts({
  stock = [],
  monthlyDonations = [],
  requestsByStatus = [],
  loading = false,
}) {
  const { normalized, totalUnits, maxUnits, segments, radius } = useMemo(() => {
    const norm = stock.map((entry, index) => ({
      group: entry.group ?? entry.bloodGroup ?? `Group ${index + 1}`,
      units: Math.max(0, Number(entry.units) || 0),
      color: SLICE_COLORS[index % SLICE_COLORS.length],
    }));
    const tot = norm.reduce((sum, item) => sum + item.units, 0);
    const max = Math.max(1, ...norm.map((item) => item.units));
    const r = 64;
    const circ = 2 * Math.PI * r;
    let cumulativeOffset = 0;
    const segs = norm.map((item) => {
      const fraction = tot > 0 ? item.units / tot : 0;
      const dashLength = fraction * circ;
      const segment = {
        ...item,
        dashArray: `${dashLength} ${Math.max(0, circ - dashLength)}`,
        dashOffset: -cumulativeOffset,
      };
      cumulativeOffset += dashLength;
      return segment;
    });
    return { normalized: norm, totalUnits: tot, maxUnits: max, segments: segs, radius: r };
  }, [stock]);

  const chartW = 340;
  const chartH = 130;
  const padX = 24;
  const padY = 18;

  const { points, polylinePoints } = useMemo(() => {
    const maxDonations = Math.max(1, ...monthlyDonations.map((d) => Number(d.donations) || 0));
    const pts = monthlyDonations.map((item, idx) => {
      const x = monthlyDonations.length <= 1
        ? chartW / 2
        : padX + (idx / (monthlyDonations.length - 1)) * (chartW - padX * 2);
      const y = chartH - padY - ((Number(item.donations) || 0) / maxDonations) * (chartH - padY * 2);
      return { ...item, x, y };
    });
    return { points: pts, polylinePoints: pts.map((p) => `${p.x},${p.y}`).join(" ") };
  }, [monthlyDonations]);

  const totalReq = useMemo(
    () => requestsByStatus.reduce((sum, r) => sum + Number(r.count || 0), 0),
    [requestsByStatus],
  );

  return (
    <div className="ll-charts-grid">
      {/* 1. Blood Group Distribution Donut */}
      <article className="panel ll-glass-panel ll-chart-panel">
        <div className="panel-heading">
          <div>
            <h3>Blood Group Distribution</h3>
            <p className="muted">Share of non-expired units across all 8 groups</p>
          </div>
          <span className="tag">Donut</span>
        </div>

        {loading ? (
          <p className="empty-note">Updating distribution chart…</p>
        ) : totalUnits === 0 ? (
          <p className="empty-note">No active blood units available to chart.</p>
        ) : (
          <div className="ll-donut-wrap">
            <svg className="ll-donut-svg" viewBox="0 0 180 180" role="img" aria-label={`Blood group distribution totaling ${totalUnits} units`}>
              <circle cx="90" cy="90" r={radius} fill="none" stroke="var(--ll-chart-track)" strokeWidth="22" />
              <g transform="rotate(-90 90 90)">
                {segments.map((seg) => (
                  <circle
                    key={seg.group}
                    cx="90"
                    cy="90"
                    r={radius}
                    fill="none"
                    stroke={seg.color}
                    strokeWidth="22"
                    strokeDasharray={seg.dashArray}
                    strokeDashoffset={seg.dashOffset}
                    strokeLinecap="butt"
                  >
                    <title>{`${seg.group}: ${seg.units} units`}</title>
                  </circle>
                ))}
              </g>
              <text x="90" y="86" textAnchor="middle" className="ll-donut-center-value">
                {totalUnits.toLocaleString()}
              </text>
              <text x="90" y="106" textAnchor="middle" className="ll-donut-center-label">
                TOTAL UNITS
              </text>
            </svg>

            <div className="ll-chart-legend">
              {normalized.map((item) => (
                <div className="ll-legend-item" key={item.group}>
                  <span className="ll-legend-label">
                    <span className="ll-legend-swatch" style={{ backgroundColor: item.color }} aria-hidden="true" />
                    {item.group}
                  </span>
                  <span>{item.units}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </article>

      {/* 2. Inventory by Blood Group Bar Chart */}
      <article className="panel ll-glass-panel ll-chart-panel">
        <div className="panel-heading">
          <div>
            <h3>Inventory Capacity & Alerts</h3>
            <p className="muted">Comparative stock levels with critical thresholds</p>
          </div>
          <span className="tag">Bar Chart</span>
        </div>

        {loading ? (
          <p className="empty-note">Updating inventory bars…</p>
        ) : normalized.length === 0 ? (
          <p className="empty-note">No inventory records available to chart.</p>
        ) : (
          <div className="ll-bar-chart">
            {normalized.map((item) => {
              const pct = item.units <= 0 ? 2 : Math.max(6, Math.round((item.units / maxUnits) * 100));
              const isLow = item.units <= 5;
              return (
                <div className="ll-bar-row" key={item.group}>
                  <span className="ll-bar-group">{item.group}</span>
                  <div className="ll-bar-track" aria-hidden="true">
                    <div
                      className={`ll-bar-fill${isLow ? " ll-bar-fill--low" : ""}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="ll-bar-value">
                    {item.units} u{item.units === 0 ? " · Empty" : isLow ? " · Critical" : ""}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </article>

      {/* 3. Monthly Donations Trend Line Chart */}
      <article className="panel ll-glass-panel ll-chart-panel">
        <div className="panel-heading">
          <div>
            <h3>Monthly Donations</h3>
            <p className="muted">Recorded donations grouped by month</p>
          </div>
          <span className="tag">Trend</span>
        </div>

        {loading ? (
          <p className="empty-note">Loading donation trend…</p>
        ) : points.length === 0 ? (
          <p className="empty-note">No dated donation records yet.</p>
        ) : (
          <div className="ll-line-chart-wrap">
            <svg className="ll-line-svg" viewBox={`0 0 ${chartW} ${chartH}`} role="img" aria-label="Monthly donations trend">
              <defs>
                <linearGradient id="llLineGrad" x1="0" x2="1" y1="0" y2="0">
                  <stop offset="0%" stopColor="#B98278" />
                  <stop offset="100%" stopColor="#E8C8BD" />
                </linearGradient>
              </defs>
              <line x1={padX} y1={chartH - padY} x2={chartW - padX} y2={chartH - padY} stroke="var(--ll-border)" strokeWidth="1" />
              {points.length > 1 && (
                <polyline
                  fill="none"
                  stroke="url(#llLineGrad)"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={polylinePoints}
                />
              )}
              {points.map((p) => (
                <g key={p.month}>
                  <circle cx={p.x} cy={p.y} r="5" fill="#E8C8BD" stroke="#351321" strokeWidth="2">
                    <title>{`${p.month}: ${p.donations} donations (${p.volumeMl} ml)`}</title>
                  </circle>
                  <text x={p.x} y={chartH - 2} textAnchor="middle" className="ll-line-axis-label">
                    {p.month}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        )}
      </article>

      {/* 4. Blood Requests by Status */}
      <article className="panel ll-glass-panel ll-chart-panel">
        <div className="panel-heading">
          <div>
            <h3>Blood Requests by Status</h3>
            <p className="muted">Live breakdown of recorded care requests</p>
          </div>
          <span className="tag">Requests</span>
        </div>

        {loading ? (
          <p className="empty-note">Loading request breakdown…</p>
        ) : totalReq === 0 ? (
          <p className="empty-note">No blood requests recorded yet.</p>
        ) : (
          <div className="ll-segmented-wrap">
            <div className="ll-segmented-bar" role="img" aria-label={`Total ${totalReq} blood requests`}>
              {requestsByStatus.map((item) => {
                const widthPct = Math.max(8, Math.round((item.count / totalReq) * 100));
                const color = REQUEST_STATUS_COLORS[String(item.status).toLowerCase()] ?? "#B98278";
                return (
                  <div
                    key={item.status}
                    className="ll-segmented-slice"
                    style={{ width: `${widthPct}%`, backgroundColor: color }}
                    title={`${item.status}: ${item.count}`}
                  />
                );
              })}
            </div>
            <div className="ll-chart-legend">
              {requestsByStatus.map((item) => {
                const color = REQUEST_STATUS_COLORS[String(item.status).toLowerCase()] ?? "#B98278";
                return (
                  <div className="ll-legend-item" key={item.status}>
                    <span className="ll-legend-label">
                      <span className="ll-legend-swatch" style={{ backgroundColor: color }} aria-hidden="true" />
                      {item.status}
                    </span>
                    <span>{item.count}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </article>
    </div>
  );
}

export default memo(DashboardCharts);
