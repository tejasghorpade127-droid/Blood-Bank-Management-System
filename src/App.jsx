import React, { lazy, Suspense, useEffect, useState } from "react";
import {
  addSeedRecord,
  getPendingSeedStaff,
  getSeedDashboard,
  getSeedFields,
  getSeedRecords,
  getSeedSession,
  loginSeedUser,
  logoutSeedUser,
  registerSeedStaff,
  updateSeedStaffStatus,
} from "./seed-data.js";

const HeartScene = lazy(() => import("./HeartScene.jsx"));

const seedDataMode = import.meta.env.VITE_SEED_DATA === true;
const seedAdminCredentials = {
  username: import.meta.env.VITE_SEED_ADMIN_USERNAME,
  password: import.meta.env.VITE_SEED_ADMIN_PASSWORD,
};

async function apiRequest(path, options = {}) {
  if (seedDataMode) {
    throw new Error("API calls are disabled while offline seed mode is active.");
  }
  let response;
  try {
    response = await fetch(path, {
      ...options,
      credentials: "same-origin",
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers,
      },
    });
  } catch {
    throw new Error("Cannot reach the server. Start the app with npm run dev and check the API configuration.");
  }
  const responseText = await response.text();
  let result;
  try {
    result = JSON.parse(responseText);
  } catch {
    throw new Error("The API is unavailable. Configure MySQL in .env, run npm run db:setup, then restart the app.");
  }
  if (!response.ok) {
    const error = new Error(result.error || "The request could not be completed.");
    error.status = response.status;
    throw error;
  }
  return result;
}

const navigation = [
  { id: "dashboard", label: "Dashboard", icon: "▦", group: "MAIN MENU" },
  { id: "donors", label: "Donors", icon: "♡", group: "MANAGEMENT" },
  { id: "recipients", label: "Recipients", icon: "♧" },
  { id: "hospitals", label: "Hospitals", icon: "⌂" },
  { id: "blood_banks", label: "Blood Banks", icon: "✚" },
  { id: "blood_stock", label: "Blood Stock", icon: "▤" },
  { id: "blood_donation", label: "Donations", icon: "♥" },
  { id: "blood_request", label: "Blood Requests", icon: "⇧" },
  { id: "blood_transaction", label: "Transactions", icon: "⇄" },
  { id: "doctors", label: "Doctors", icon: "⚕" },
  { id: "staff", label: "Staff", icon: "♙" },
  { id: "blood_test", label: "Blood Tests", icon: "☑" },
  { id: "appointment", label: "Appointments", icon: "▣" },
];

const stats = [
  { key: "donors", label: "Total Donors", note: "Registered donors", icon: "♡", color: "red" },
  { key: "banks", label: "Blood Banks", note: "Registered blood banks", icon: "✚", color: "pink" },
  { key: "units", label: "Blood Units", note: "Non-expired inventory", icon: "▤", color: "orange" },
  { key: "requests", label: "Blood Requests", note: "Recorded requests", icon: "⇧", color: "purple" },
];

const quickActions = [
  { label: "Register Donor", page: "donors" },
  { label: "Record Donation", page: "blood_donation" },
  { label: "Add Blood Request", page: "blood_request" },
  { label: "Schedule Appointment", page: "appointment" },
];

function LandingPage({ onLogin, onRegister, apiStatusError, seedMode }) {
  return (
    <div className="public-page">
      <header className="public-header">
        <a className="brand public-brand" href="#home" aria-label="LifeLine home">
          <span className="brand-icon" aria-hidden="true">✚</span>
          <span><strong>LifeLine</strong><small>Blood Bank System</small></span>
        </a>
        <div className="public-header-actions">
          <button className="landing-secondary" onClick={onLogin}>Staff login</button>
          <button className="primary-btn" onClick={onRegister}>Request staff access</button>
        </div>
      </header>
      {seedMode && <p className="offline-mode-notice" role="status">Offline seed mode is active. No API or MySQL connection is used.</p>}
      {apiStatusError && <p className="public-api-error" role="alert">{apiStatusError}</p>}
      <main className="landing-main" id="home">
        <section className="landing-hero">
          <div className="landing-copy">
            <p className="eyebrow">WHEN BLOOD MOVES, HOPE MOVES</p>
            <h1>Keep life flowing.</h1>
            <p className="landing-description">
              Connect donors, blood banks, and care teams. Keep vital blood
              information moving to the people who need it.
            </p>
            <div className="landing-actions">
              <button className="primary-btn" onClick={onLogin}>Open staff portal <span aria-hidden="true">→</span></button>
              <a className="landing-secondary" href="#how-it-helps">Learn more</a>
            </div>
            <div className="landing-proof"><span className="proof-pulse">♥</span><span><strong>One connected view</strong><small>Donors · inventory · requests</small></span></div>
          </div>
          <div className="landing-visual">
            <div className="blood-flow-label"><span className="live-dot" /> HUMAN HEART <span>•</span> 3D MODEL</div>
            <Suspense fallback={<div className="heart-scene-loading" role="status">Preparing the 3D heart…</div>}>
              <HeartScene />
            </Suspense>
            <div className="landing-visual-copy">
              <span>ANATOMY IN MOTION</span>
              <strong>Explore the heart.</strong>
              <small>Rotate to inspect the major vessels and coronary arteries.</small>
            </div>
            <div className="landing-visual-badge"><span>✚</span> LifeLine <span className="badge-status">HEARTBEAT</span></div>
          </div>
        </section>
        <section className="landing-highlights" id="how-it-helps" aria-label="How LifeLine helps">
          <article><span className="highlight-icon">♡</span><h2>People at the heart</h2><p>Keep donor and care-team records organized in one place.</p></article>
          <article><span className="highlight-icon">▤</span><h2>Know what is available</h2><p>See blood inventory by group and support timely coordination.</p></article>
          <article><span className="highlight-icon">⇧</span><h2>Move care forward</h2><p>Keep requests visible so teams can coordinate the next step.</p></article>
        </section>
        <section className="landing-impact" aria-label="A connected care network">
          <div className="impact-copy">
            <p className="eyebrow">A CLEARER VIEW FOR EVERY TEAM</p>
            <h2>From donation to delivery, keep every detail in sync.</h2>
            <p>LifeLine brings the essential parts of blood bank coordination into one calm, easy-to-follow workspace, so staff can spend less time searching and more time supporting care.</p>
          </div>
          <div className="impact-points">
            <div><span>01</span><section><h3>Capture the essentials</h3><p>Maintain donor, hospital, and staff records in a shared system.</p></section></div>
            <div><span>02</span><section><h3>See inventory clearly</h3><p>Track available blood units and keep stock information current.</p></section></div>
            <div><span>03</span><section><h3>Coordinate the next step</h3><p>Keep requests and appointments visible to the people who manage them.</p></section></div>
          </div>
        </section>
        <section className="landing-capabilities" aria-labelledby="capabilities-title">
          <div className="capabilities-heading">
            <p className="eyebrow">THE DETAILS THAT KEEP CARE MOVING</p>
            <h2 id="capabilities-title">One workspace for the work behind every donation.</h2>
            <p>Bring day-to-day blood bank operations together, from the first donor record to the follow-up appointment.</p>
          </div>
          <div className="capability-grid">
            <article><span>01 / PEOPLE</span><h3>Donor management</h3><p>Keep donor profiles easy to find and update when teams need a clear view.</p></article>
            <article><span>02 / SUPPLY</span><h3>Blood stock</h3><p>Review blood group inventory and recorded units in one organized place.</p></article>
            <article><span>03 / COORDINATION</span><h3>Requests &amp; transactions</h3><p>Follow blood requests and related activity through a shared record.</p></article>
            <article><span>04 / CARE TEAMS</span><h3>Hospitals &amp; staff</h3><p>Keep hospital, doctor, and staff information connected to the workflow.</p></article>
            <article><span>05 / FOLLOW-UP</span><h3>Appointments</h3><p>Make upcoming appointments visible so teams can plan the next step.</p></article>
            <article><span>06 / OVERSIGHT</span><h3>Blood tests</h3><p>Organize test records alongside the rest of the blood bank operation.</p></article>
          </div>
        </section>
        <section className="landing-workflow" aria-labelledby="workflow-title">
          <div className="workflow-heading">
            <p className="eyebrow">A SIMPLE, CONNECTED FLOW</p>
            <h2 id="workflow-title">Keep the next step in view.</h2>
            <p>Bring related records together so staff can follow routine coordination from one stage to the next.</p>
          </div>
          <div className="workflow-steps">
            <article><span className="workflow-number">01</span><div className="workflow-symbol">♡</div><h3>Connect people</h3><p>Start with donor, hospital, doctor, and staff information that teams can find when they need it.</p></article>
            <article><span className="workflow-number">02</span><div className="workflow-symbol">＋</div><h3>Record activity</h3><p>Keep donation, blood test, and appointment details organized alongside the relevant records.</p></article>
            <article><span className="workflow-number">03</span><div className="workflow-symbol">↗</div><h3>Coordinate requests</h3><p>Review requests, inventory, and transactions to help staff manage the next action.</p></article>
          </div>
        </section>
        <section className="landing-details" aria-label="LifeLine at a glance">
          <div><span className="details-mark">L</span><div><h2>Made for everyday blood bank operations</h2><p>Move between a clear dashboard and focused records for donors, recipients, hospitals, blood banks, stock, donations, requests, transactions, doctors, staff, tests, and appointments.</p></div></div>
          <button className="landing-secondary" onClick={onLogin}>Explore the staff portal <span aria-hidden="true">→</span></button>
        </section>
        <section className="landing-cta">
          <div><p className="eyebrow">CARE WORKS BETTER TOGETHER</p><h2>Make every connection count.</h2><p>Sign in to your staff workspace and help keep the flow of care moving.</p></div>
          <button className="primary-btn" onClick={onLogin}>Enter the staff portal <span aria-hidden="true">→</span></button>
        </section>
        <p className="landing-footer">LifeLine Blood Bank Management System <span>•</span> Helping care move forward</p>
      </main>
    </div>
  );
}

function LoginPage({ onLogin, onBack, initialMode = "login", onModeChange, seedMode, adminCredentials }) {
  const [mode, setMode] = useState(initialMode);
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function changeMode(nextMode) {
    setMode(nextMode);
    setError("");
    setNotice("");
    onModeChange(nextMode);
  }

  async function submitLogin(event) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setNotice("");
    try {
      if (mode === "register") {
        if (password !== confirmPassword) {
          setError("The passwords do not match.");
          return;
        }
        const message = seedMode
          ? await registerSeedStaff({ fullName, username, password }, adminCredentials)
          : (await apiRequest("/api/auth/register", {
              method: "POST",
              body: JSON.stringify({ fullName, username, password }),
            })).message;
        setNotice(message);
        setPassword("");
        setConfirmPassword("");
        setMode("login");
        onModeChange("login");
      } else {
        const authenticatedUser = seedMode
          ? await loginSeedUser(username, password, adminCredentials)
          : (await apiRequest("/api/auth/login", {
              method: "POST",
              body: JSON.stringify({ username, password }),
            })).user;
        onLogin(authenticatedUser);
      }
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="login-page">
      <button className="login-back" onClick={onBack}>← Back to home</button>
      <section className="login-card">
        <div className="login-brand">
          <span className="brand-icon" aria-hidden="true">✚</span>
          <span><strong>LifeLine</strong><small>Blood Bank System</small></span>
        </div>
        <p className="eyebrow">{mode === "register" ? "STAFF ACCESS REQUEST" : "STAFF PORTAL"}</p>
        <h1>{mode === "register" ? "Create your account" : "Welcome back"}</h1>
        <p className="login-intro">
          {mode === "register"
            ? `Request staff access. An administrator must approve your account.${seedMode ? " Requests are saved in this browser." : ""}`
            : `Sign in to manage your blood bank dashboard.${seedMode ? " Offline demo accounts are stored in this browser." : ""}`}
        </p>
        {notice && <p className="login-notice" role="status">{notice}</p>}
        <form className="login-form" onSubmit={submitLogin}>
          {mode === "register" && (
            <>
              <label htmlFor="staff-name">Full name</label>
              <input
                id="staff-name"
                autoComplete="name"
                required
                maxLength={100}
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                placeholder="Enter your full name"
              />
            </>
          )}
          <label htmlFor="admin-username">Username</label>
          <input
            id="admin-username"
            autoComplete="username"
            required
            minLength={3}
            maxLength={32}
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            placeholder="Enter your username"
          />
          <label htmlFor="admin-password">Password</label>
          <input
            id="admin-password"
            type="password"
            autoComplete="current-password"
            required
            minLength={mode === "register" ? 8 : undefined}
            maxLength={128}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Enter your password"
          />
          {mode === "register" && (
            <>
              <label htmlFor="confirm-password">Confirm password</label>
              <input
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                maxLength={128}
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Re-enter your password"
              />
            </>
          )}
          {error && <p className="login-error" role="alert">{error}</p>}
          <button className="primary-btn login-submit" type="submit" disabled={submitting}>
            {submitting ? "Please wait..." : mode === "register" ? "Request account" : "Sign in"}
          </button>
        </form>
        <p className="login-switch">
          {mode === "register" ? "Already have an account?" : "Need staff access?"}{" "}
          <button onClick={() => changeMode(mode === "register" ? "login" : "register")}>
            {mode === "register" ? "Sign in" : "Create account"}
          </button>
        </p>
        <p className="login-demo-warning">Staff accounts require administrator approval before sign-in.</p>
      </section>
    </main>
  );
}

function Dashboard({ onNavigate, dashboardData, dashboardLoading, dashboardError, seedMode, user }) {
  const maxUnits = Math.max(1, ...(dashboardData?.stock ?? []).map((item) => Number(item.units)));
  const firstName = user?.fullName?.trim().split(/\s+/)[0] || "there";
  const greetingName = user?.role === "admin" ? "ADMINISTRATOR" : firstName.toUpperCase();
  const stockCount = dashboardLoading ? "…" : dashboardData?.stats?.units ?? "—";
  const formatCount = (value) => Number(value ?? 0).toLocaleString();
  const overviewSummary = dashboardLoading
    ? "Refreshing your donor, inventory, and request summary…"
    : dashboardData
      ? `${formatCount(dashboardData.stats.donors)} donor records · ${formatCount(dashboardData.stats.banks)} blood banks · ${formatCount(dashboardData.stats.requests)} blood request records`
      : "Monitor donor registrations, available inventory, and blood requests in one place.";
  return (
    <section className="page active dashboard-page">
      <div className="dashboard-hero">
        <div className="dashboard-hero-copy">
          <p className="dashboard-kicker">WELCOME BACK, {greetingName}</p>
          <h1>Care in motion.<br /><span>Clarity at a glance.</span></h1>
          <p>Coordinate donors, blood inventory, and care requests from one connected workspace.</p>
          <div className="dashboard-hero-meta">
            <span className="system-pill"><i />{seedMode ? "Offline workspace" : "Connected workspace"}</span>
            <span className="dashboard-date">
              {new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date())}
            </span>
          </div>
        </div>
        <div className="dashboard-inventory-card">
          <span className="inventory-card-icon" aria-hidden="true">✚</span>
          <span className="inventory-card-label">BLOOD UNITS</span>
          <strong>{stockCount}</strong>
          <small>Non-expired inventory</small>
          <button onClick={() => onNavigate("blood_stock")}>View inventory <span aria-hidden="true">→</span></button>
        </div>
      </div>

      <div className="dashboard-section-heading">
        <div>
          <p className="dashboard-section-eyebrow">NETWORK SNAPSHOT</p>
          <h2>Operations at a glance</h2>
          <p>{overviewSummary}</p>
        </div>
        <span className="dashboard-groups-chip">
          <span aria-hidden="true">✚</span>
          {dashboardLoading ? "Updating inventory" : `${dashboardData?.stock?.length ?? 0} blood groups tracked`}
        </span>
      </div>

      <div className="stats-grid">
        {stats.map((stat) => (
          <article className={`stat-card stat-${stat.color}`} key={stat.label}>
            <div className="stat-top">
              <span>{stat.label}</span>
              <span className={`stat-icon ${stat.color}`} aria-hidden="true">{stat.icon}</span>
            </div>
            <h2>{dashboardLoading ? "…" : dashboardData?.stats?.[stat.key] ?? "—"}</h2>
            <small className={stat.label === "Total Donors" ? "positive" : ""}>{stat.note}</small>
          </article>
        ))}
      </div>

      <div className="content-grid">
        <article className="panel">
          <div className="panel-heading">
            <div>
              <h3>Blood Stock Overview</h3>
              <p className="muted">Non-expired inventory by blood group</p>
            </div>
            <span className="tag">Inventory</span>
          </div>
          <div className="stock-list">
            {(dashboardData?.stock ?? []).map((stock) => {
              const group = stock.group ?? stock.bloodGroup;
              return (
                <div className="stock-row" key={group}>
                  <b>{group}</b>
                  <div className="bar"><i style={{ width: `${(Number(stock.units) / maxUnits) * 100}%` }} /></div>
                  <strong>{stock.units} units</strong>
                </div>
              );
            })}
            {!dashboardLoading && dashboardData?.stock?.length === 0 && (
              <p className="empty-note">{seedMode ? "No local blood stock seed records are available." : "No blood stock records. Import the application tables and check the API configuration."}</p>
            )}
          </div>
          <p className="stock-footnote">Inventory totals exclude expired units. Bars compare each group with the highest available stock.</p>
        </article>

        <article className="panel">
          <div className="panel-heading">
            <div>
              <h3>Quick Actions</h3>
              <p className="muted">Common tasks for your care team</p>
            </div>
          </div>
          <div className="quick-actions">
            {quickActions.map((action) => (
              <button key={action.page} onClick={() => onNavigate(action.page)}>
                <span className="quick-action-icon" aria-hidden="true">
                  {navigation.find((item) => item.id === action.page)?.icon ?? "+"}
                </span>
                <span>{action.label}</span>
                <span className="quick-action-arrow" aria-hidden="true">↗</span>
              </button>
            ))}
          </div>
        </article>
      </div>

      <article className="panel recent-panel">
        <div className="panel-heading">
          <div>
            <h3>Recent Donors</h3>
            <p className="muted">{seedMode ? "Latest donor records from local seed data" : "Latest donor records from your connected database"}</p>
          </div>
          {dashboardData && <span className="recent-count-chip">{dashboardData.recentDonors.length} recent records</span>}
          <button className="text-button" onClick={() => onNavigate("donors")}>View all →</button>
        </div>
        {dashboardError && <p className="data-error" role="alert">{dashboardError}</p>}
        {dashboardLoading ? (
          <p className="empty-note">Loading records from MySQL…</p>
        ) : dashboardData ? (
          dashboardData.recentDonors.length > 0
            ? <DonorTable rows={dashboardData.recentDonors} />
            : <p className="empty-note">{seedMode ? "No local donor seed records are available." : "No donor records. Import the application tables and check the API configuration."}</p>
        ) : (
          <p className="empty-note">Dashboard data is unavailable.</p>
        )}
      </article>
      <p className="footnote">{seedMode ? "Sample records are bundled locally for offline use." : "Live records from the Blood Bank Management System database."}</p>
    </section>
  );
}

function DonorTable({ rows }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr><th>DONOR</th><th>BLOOD GROUP</th><th>CITY</th><th>PHONE</th><th>STATUS</th></tr>
        </thead>
        <tbody>
          {rows.map((donor) => (
            <tr key={donor.phone}>
              <td><span className="person"><span className="mini-avatar">{donor.name[0]}</span>{donor.name}</span></td>
              <td>{donor.bloodGroup}</td>
              <td>{donor.city}</td>
              <td>{donor.phone}</td>
              <td><span className="status">Registered</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function RecordsTable({ columns, rows }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>{columns.map((column) => <th key={column.key}>{column.label.toUpperCase()}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr key={row.id ?? rowIndex}>
              {columns.map((column) => (
                <td key={column.key}>{row[column.key] ?? "—"}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function StaffApprovals({ seedMode }) {
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadPending() {
    setLoading(true);
    setError("");
    try {
      if (seedMode) {
        setStaff(getPendingSeedStaff());
      } else {
        const result = await apiRequest("/api/staff/pending");
        setStaff(result.staff);
      }
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPending();
  }, [seedMode]);

  async function updateStaff(id, status) {
    setError("");
    setMessage("");
    try {
      const notice = seedMode
        ? updateSeedStaffStatus(id, status)
        : (await apiRequest(`/api/staff/${id}/status`, {
            method: "PATCH",
            body: JSON.stringify({ status }),
          })).message;
      setMessage(notice);
      setStaff((current) => current.filter((entry) => entry.id !== id));
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  if (loading) return <p className="empty-note">Loading account requests…</p>;
  return (
    <>
      {error && <p className="data-error" role="alert">{error}</p>}
      {message && <p className="login-notice" role="status">{message}</p>}
      {staff.length === 0 ? (
        <p className="empty-note">There are no staff access requests waiting for approval.</p>
      ) : (
        <div className="approval-list">
          {staff.map((entry) => (
            <div className="approval-row" key={entry.id}>
              <div><strong>{entry.fullName}</strong><small>@{entry.username}</small></div>
              <div className="approval-actions">
                <button className="approve-button" onClick={() => updateStaff(entry.id, "active")}>Approve</button>
                <button className="reject-button" onClick={() => updateStaff(entry.id, "rejected")}>Reject</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

function ManagementPage({ item, role, seedMode, onRecordCreated }) {
  const [search, setSearch] = useState("");
  const [columns, setColumns] = useState([]);
  const [fields, setFields] = useState([]);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [formValues, setFormValues] = useState({});
  const [saving, setSaving] = useState(false);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const staffPageRestricted = item.id === "staff" && role !== "admin";

  useEffect(() => {
    if (staffPageRestricted) return undefined;
    let active = true;
    setLoading(true);
    setError("");
    if (seedMode) {
      try {
        const result = getSeedRecords(item.id, search);
        setColumns(result.columns);
        setFields(getSeedFields(item.id));
        setRecords(result.rows);
      } catch (requestError) {
        setError(requestError.message);
      } finally {
        setLoading(false);
      }
      return () => { active = false; };
    }

    apiRequest(`/api/records/${item.id}?search=${encodeURIComponent(search)}`)
      .then((result) => {
        if (active) {
          setColumns(result.columns);
          setFields(result.fields ?? []);
          setRecords(result.rows);
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [item.id, role, search, staffPageRestricted, seedMode, refreshVersion]);

  function openRecordForm() {
    setError("");
    setNotice("");
    setFormValues({});
    setFormOpen(true);
  }

  function closeRecordForm() {
    setError("");
    setFormOpen(false);
  }

  async function submitRecord(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    const values = Object.fromEntries(fields.map((field) => [field.key, formValues[field.key] ?? ""]));
    try {
      if (seedMode) {
        addSeedRecord(item.id, values);
        setNotice("Record added to this browser’s offline data.");
      } else {
        const result = await apiRequest(`/api/records/${item.id}`, {
          method: "POST",
          body: JSON.stringify(values),
        });
        setNotice(result.message);
      }
      setFormOpen(false);
      setFormValues({});
      setRefreshVersion((current) => current + 1);
      onRecordCreated();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="page active">
      <div className="page-heading">
        <div>
          <p className="eyebrow">MANAGEMENT</p>
          <h1>{item.label}</h1>
          <p className="muted">Browse and search {item.label.toLowerCase()} records {seedMode ? "from local seed data." : "from MySQL."}</p>
        </div>
        {role === "admin" && !staffPageRestricted && (
          <button
            className="primary-btn record-add-toggle"
            type="button"
            aria-expanded={formOpen}
            onClick={() => formOpen ? closeRecordForm() : openRecordForm()}
          >
            {formOpen ? "Close form" : "+ Add record"}
          </button>
        )}
      </div>
      <article className="panel table-panel">
        {staffPageRestricted ? (
          <div className="empty-note">Staff records and account approvals are only available to administrators.</div>
        ) : (
          <>
            {item.id === "staff" && (
              <section className="staff-access-section">
                <h2>Staff account requests</h2>
                <p className="muted">Approve or reject access requests before staff can sign in.</p>
                <StaffApprovals seedMode={seedMode} />
              </section>
            )}
            {notice && <p className="record-success" role="status">{notice}</p>}
            {formOpen && (
              <form className="record-entry-form" onSubmit={submitRecord}>
                <div className="record-entry-heading">
                  <div>
                    <h2>Add new record</h2>
                    <p>{seedMode ? "This record is saved in this browser." : "Linked record IDs must already exist in the database."}</p>
                  </div>
                </div>
                <div className="record-entry-grid">
                  {fields.map((field) => (
                    <div className="record-entry-field" key={field.key}>
                      <label htmlFor={`record-field-${field.key}`}>
                        {field.label}{field.required && <span aria-hidden="true"> *</span>}
                      </label>
                      {field.type === "select" ? (
                        <select
                          id={`record-field-${field.key}`}
                          required={field.required}
                          value={formValues[field.key] ?? ""}
                          onChange={(event) => setFormValues((current) => ({ ...current, [field.key]: event.target.value }))}
                        >
                          {!field.required && <option value="">Not specified</option>}
                          {field.required && <option value="">Choose {field.label.toLowerCase()}</option>}
                          {field.options.map((option) => <option key={option} value={option}>{option}</option>)}
                        </select>
                      ) : field.type === "textarea" ? (
                        <textarea
                          id={`record-field-${field.key}`}
                          required={field.required}
                          value={formValues[field.key] ?? ""}
                          onChange={(event) => setFormValues((current) => ({ ...current, [field.key]: event.target.value }))}
                        />
                      ) : (
                        <input
                          id={`record-field-${field.key}`}
                          type={field.type}
                          required={field.required}
                          step={field.type === "number" ? "any" : undefined}
                          value={formValues[field.key] ?? ""}
                          onChange={(event) => setFormValues((current) => ({ ...current, [field.key]: event.target.value }))}
                        />
                      )}
                    </div>
                  ))}
                </div>
                <div className="record-entry-actions">
                  <button className="secondary-btn" type="button" onClick={closeRecordForm}>Cancel</button>
                  <button className="primary-btn" type="submit" disabled={saving || loading || fields.length === 0}>
                    {saving ? "Saving…" : "Save record"}
                  </button>
                </div>
              </form>
            )}
            <div className="toolbar">
              <input
                type="search"
                aria-label={`Search ${item.label.toLowerCase()}`}
                placeholder={`Search ${item.label.toLowerCase()}...`}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              <span className="record-count">{loading ? "Loading…" : `${records.length} records`}</span>
            </div>
            {error && <p className="data-error" role="alert">{error}</p>}
            {!error && records.length > 0 && <RecordsTable columns={columns} rows={records} />}
            {!loading && !error && records.length === 0 && (
              <div className="empty-note">
                {search
                  ? "No records match that search."
                  : seedMode
                    ? `No local ${item.label.toLowerCase()} seed records are available.`
                    : `No ${item.label.toLowerCase()} found. Check the MySQL tables and API configuration.`}
              </div>
            )}
          </>
        )}
      </article>
      <p className="footnote">{seedMode ? "Sample records are bundled locally for offline use." : "Data shown here is read from the MySQL database."}</p>
    </section>
  );
}

export default function App() {
  const [screen, setScreen] = useState("landing");
  const [loginMode, setLoginMode] = useState("login");
  const [activePage, setActivePage] = useState("dashboard");
  const [menuOpen, setMenuOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [dashboardData, setDashboardData] = useState(null);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [dashboardError, setDashboardError] = useState("");
  const [apiStatusError, setApiStatusError] = useState("");
  const [dashboardRefresh, setDashboardRefresh] = useState(0);
  const currentPage = navigation.find((item) => item.id === activePage) ?? navigation[0];

  useEffect(() => {
    let active = true;
    if (seedDataMode) {
      try {
        const savedUser = getSeedSession();
        if (savedUser) {
          setUser(savedUser);
          setScreen("dashboard");
        }
      } catch (error) {
        if (active) setApiStatusError(error.message);
      }
      return () => { active = false; };
    }

    apiRequest("/api/auth/me")
      .then((result) => {
        if (!active) return;
        setUser(result.user);
        setScreen("dashboard");
      })
      .catch((error) => {
        if (active && error.status !== 401) setApiStatusError(error.message);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (screen !== "dashboard" || !user) return undefined;
    let active = true;
    setDashboardLoading(true);
    setDashboardError("");
    if (seedDataMode) {
      try {
        setDashboardData(getSeedDashboard());
      } catch (error) {
        setDashboardError(error.message);
      } finally {
        setDashboardLoading(false);
      }
      return () => { active = false; };
    }

    apiRequest("/api/dashboard")
      .then((result) => {
        if (active) setDashboardData(result);
      })
      .catch((error) => {
        if (active) setDashboardError(error.message);
      })
      .finally(() => {
        if (active) setDashboardLoading(false);
      });
    return () => { active = false; };
  }, [screen, user, dashboardRefresh]);

  function handleLogin(authenticatedUser) {
    setUser(authenticatedUser);
    setApiStatusError("");
    setActivePage("dashboard");
    setScreen("dashboard");
  }

  function handleRecordCreated() {
    setDashboardRefresh((current) => current + 1);
  }

  async function handleLogout() {
    try {
      if (seedDataMode) logoutSeedUser();
      else await apiRequest("/api/auth/logout", { method: "POST" });
    } catch (error) {
      setApiStatusError(error.message);
    } finally {
      setUser(null);
      setDashboardData(null);
      setActivePage("dashboard");
      setScreen("landing");
    }
  }

  if (screen === "landing") {
    return (
      <LandingPage
        onLogin={() => { setLoginMode("login"); setScreen("login"); }}
        onRegister={() => { setLoginMode("register"); setScreen("login"); }}
        apiStatusError={apiStatusError}
        seedMode={seedDataMode}
      />
    );
  }

  if (screen === "login") {
    return (
      <LoginPage
        initialMode={loginMode}
        onLogin={handleLogin}
        onBack={() => setScreen("landing")}
        onModeChange={setLoginMode}
        seedMode={seedDataMode}
        adminCredentials={seedAdminCredentials}
      />
    );
  }

  function navigate(page) {
    setActivePage(page);
    setMenuOpen(false);
  }

  return (
    <>
      <aside className={`sidebar${menuOpen ? " open" : ""}`}>
        <div className="brand">
          <span className="brand-icon" aria-hidden="true">✚</span>
          <div><strong>LifeLine</strong><small>Blood Bank System</small></div>
        </div>
        {navigation.map((item) => (
          <React.Fragment key={item.id}>
            {item.group && <p className="menu-label">{item.group}</p>}
            <button
              className={`nav-link${activePage === item.id ? " active" : ""}`}
              aria-current={activePage === item.id ? "page" : undefined}
              onClick={() => navigate(item.id)}
            >
              <span className="nav-icon" aria-hidden="true">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          </React.Fragment>
        ))}
        <div className="sidebar-bottom">
          <span className="sidebar-status"><i />SYSTEM STATUS</span>
          <b>{seedDataMode ? "Offline seed data" : "MySQL connected"}</b>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <button
              className="menu-toggle"
              aria-label={menuOpen ? "Close navigation" : "Open navigation"}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
            >
              ☰
            </button>
            <span className="breadcrumb">Pages / <b>{currentPage.label}</b></span>
          </div>
          <div className="profile">
            <span className="avatar">A</span>
            <span><b>{user?.fullName ?? "Staff member"}</b><small>{user?.role === "admin" ? "Administrator" : "Blood Bank Staff"}</small></span>
            <button className="logout-button" onClick={handleLogout}>Log out</button>
          </div>
        </header>
        {activePage === "dashboard"
          ? <Dashboard
              onNavigate={navigate}
              dashboardData={dashboardData}
              dashboardLoading={dashboardLoading}
              dashboardError={dashboardError}
              seedMode={seedDataMode}
              user={user}
            />
          : <ManagementPage
              key={activePage}
              item={currentPage}
              role={user?.role}
              seedMode={seedDataMode}
              onRecordCreated={handleRecordCreated}
            />}
      </main>
    </>
  );
}
