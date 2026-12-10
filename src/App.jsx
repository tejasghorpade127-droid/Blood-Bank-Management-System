import React, { lazy, Suspense, useEffect, useRef, useState } from "react";
import {
  addSeedRecord,
  deleteSeedRecord,
  getPendingSeedStaff,
  getSeedDashboard,
  getSeedFields,
  getSeedRecords,
  getSeedSession,
  loginSeedUser,
  logoutSeedUser,
  registerSeedStaff,
  updateSeedStaffStatus,
  updateSeedRecord,
} from "./seed-data.js";
import { API_ENDPOINTS } from "./config/api.js";
import { seedAdminCredentials, seedDataMode } from "./config/data-mode.js";
import { getAppPath, parseAppPath } from "./config/routes.js";
import { apiRequest } from "./services/api-client.js";

const HeartScene = lazy(() => import("./HeartScene.jsx"));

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
const managementPageIds = new Set(navigation.map((item) => item.id).filter((id) => id !== "dashboard"));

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
  const landingRef = useRef(null);
  const [bottleClicked, setBottleClicked] = useState(false);

  useEffect(() => {
    const root = landingRef.current;
    if (!root) return undefined;
    const targets = root.querySelectorAll(
      "#how-it-helps article, .landing-donation, .landing-impact .impact-copy, .impact-points > div, .capabilities-heading, .capability-grid article, .workflow-heading, .workflow-steps article, .landing-details, .landing-cta",
    );
    const hoverTargets = root.querySelectorAll(".landing-main > section, .landing-main > section article");
    const pointerHandlers = [];
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      hoverTargets.forEach((target) => {
        target.classList.add("landing-hoverable");
        const move = (event) => {
          if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
          const bounds = target.getBoundingClientRect();
          const x = Math.min(1, Math.max(0, (event.clientX - bounds.left) / bounds.width));
          const y = Math.min(1, Math.max(0, (event.clientY - bounds.top) / bounds.height));
          target.style.setProperty("--hover-tilt-x", `${(0.5 - y) * 5}deg`);
          target.style.setProperty("--hover-tilt-y", `${(x - 0.5) * 5}deg`);
          target.classList.add("pointer-hovered");
        };
        const leave = () => {
          target.classList.remove("pointer-hovered", "pointer-pressed");
          target.style.removeProperty("--hover-tilt-x");
          target.style.removeProperty("--hover-tilt-y");
        };
        const down = () => target.classList.add("pointer-pressed");
        const up = () => target.classList.remove("pointer-pressed");
        target.addEventListener("pointermove", move);
        target.addEventListener("pointerleave", leave);
        target.addEventListener("pointerdown", down);
        target.addEventListener("pointerup", up);
        pointerHandlers.push(() => {
          target.removeEventListener("pointermove", move);
          target.removeEventListener("pointerleave", leave);
          target.removeEventListener("pointerdown", down);
          target.removeEventListener("pointerup", up);
        });
      });
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
      targets.forEach((target) => target.classList.add("landing-reveal-visible"));
      return () => pointerHandlers.forEach((cleanup) => cleanup());
    }

    targets.forEach((target, index) => {
      target.classList.add("landing-reveal");
      target.style.setProperty("--reveal-delay", `${(index % 3) * 90}ms`);
      if (target.matches("#how-it-helps article, .capability-grid article")) {
        target.classList.add("reveal-rise");
      } else if (target.matches(".landing-impact .impact-copy")) {
        target.classList.add("reveal-from-left");
      } else if (target.matches(".impact-points > div")) {
        target.classList.add("reveal-from-right");
      } else if (target.matches(".workflow-steps article")) {
        target.classList.add("reveal-flip");
      } else if (target.matches(".landing-donation")) {
        target.classList.add("reveal-pop");
      } else if (target.matches(".landing-details, .landing-cta")) {
        target.classList.add("reveal-pop");
      } else {
        target.classList.add("reveal-soft");
      }
    });
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        entry.target.classList.toggle("landing-reveal-visible", entry.isIntersecting);
      });
    }, { threshold: 0.14, rootMargin: "0px 0px -35px 0px" });
    targets.forEach((target) => observer.observe(target));
    return () => {
      observer.disconnect();
      pointerHandlers.forEach((cleanup) => cleanup());
    };
  }, []);

  return (
    <div className="public-page" ref={landingRef}>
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
        <section className="landing-donation" aria-labelledby="donation-title">
          <div className="donation-copy">
            <p className="eyebrow">A SMALL ACT. A LIFE CHANGING FLOW.</p>
            <h2 id="donation-title">Every drop carries hope.</h2>
            <p>One donation can help care teams support people when they need blood. Keep each donation visible, from collection through coordination.</p>
            <button className="primary-btn donation-action" onClick={onLogin}>Explore donations <span aria-hidden="true">→</span></button>
          </div>
          <div className={`donation-bottle-stage${bottleClicked ? " is-clicked" : ""}`}>
            <button
              className="donation-bottle-button"
              type="button"
              aria-label="Tap the animated blood bottle"
              onClick={() => {
                setBottleClicked(true);
                window.setTimeout(() => setBottleClicked(false), 850);
              }}
            >
              <span className="donation-bottle-glow" aria-hidden="true" />
              <svg className="donation-bottle" viewBox="0 0 180 282" role="presentation" aria-hidden="true">
                <defs>
                  <linearGradient id="bottleGlass" x1="0" x2="1" y1="0" y2="0">
                    <stop offset="0" stopColor="#fff" stopOpacity=".82" />
                    <stop offset=".12" stopColor="#c7dade" stopOpacity=".25" />
                    <stop offset=".28" stopColor="#fff" stopOpacity=".48" />
                    <stop offset=".72" stopColor="#b7cdd2" stopOpacity=".16" />
                    <stop offset=".88" stopColor="#fff" stopOpacity=".72" />
                    <stop offset="1" stopColor="#d5e5e6" stopOpacity=".46" />
                  </linearGradient>
                  <linearGradient id="bloodFill" x1="0" x2="1" y1="0" y2="0">
                    <stop offset="0" stopColor="#78142a" />
                    <stop offset=".2" stopColor="#c32945" />
                    <stop offset=".5" stopColor="#e44858" />
                    <stop offset=".8" stopColor="#bd203e" />
                    <stop offset="1" stopColor="#701126" />
                  </linearGradient>
                  <linearGradient id="bloodSurface" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0" stopColor="#ff9aa0" stopOpacity=".84" />
                    <stop offset="1" stopColor="#e44858" stopOpacity="0" />
                  </linearGradient>
                  <clipPath id="bottleClip">
                    <path d="M51 30h78v105c0 13-5 23-15 32l-18 16v47H84v-47l-18-16c-10-9-15-19-15-32z" />
                  </clipPath>
                </defs>
                <path className="bottle-glass-shape" d="M49 22h82q5 0 5 6v108q0 23-17 39l-18 17v48q0 8-8 8H87q-8 0-8-8v-48l-18-17q-17-16-17-39V28q0-6 5-6z" fill="url(#bottleGlass)" />
                <g clipPath="url(#bottleClip)">
                  <path className="bottle-liquid" d="M49 112q41 7 82 0v24c0 13-5 23-15 32l-18 16v47H82v-47l-18-16c-10-9-15-19-15-32z" fill="url(#bloodFill)" />
                  <path d="M50 112q40 8 80 0v11q-40 7-80 0z" fill="url(#bloodSurface)" />
                  <path d="M55 137q2 17 17 28l18 17v43" fill="none" stroke="#ff9a9e" strokeOpacity=".3" strokeWidth="3" />
                  <circle cx="111" cy="144" r="2.4" fill="#ffb5b5" fillOpacity=".62" />
                  <circle cx="103" cy="157" r="1.6" fill="#ffb5b5" fillOpacity=".48" />
                  <circle cx="117" cy="132" r="1.4" fill="#ffb5b5" fillOpacity=".55" />
                </g>
                <path d="M49 22h82q5 0 5 6v108q0 23-17 39l-18 17v48q0 8-8 8H87q-8 0-8-8v-48l-18-17q-17-16-17-39V28q0-6 5-6z" fill="none" stroke="#91adb3" strokeOpacity=".42" strokeWidth="8" />
                <path d="M49 22h82q5 0 5 6v108q0 23-17 39l-18 17v48q0 8-8 8H87q-8 0-8-8v-48l-18-17q-17-16-17-39V28q0-6 5-6z" fill="none" stroke="#fff" strokeOpacity=".88" strokeWidth="3" />
                <path d="M75 237h30v18H75z" fill="#e3eceb" stroke="#fff" strokeWidth="2" />
                <path d="M72 255h36v4H72z" fill="#f8f5ed" />
                <path d="M70 259h40v12H70z" fill="#a91d38" />
                <path d="M73 261h34M73 265h34M73 269h34" stroke="#ed8a96" strokeOpacity=".7" strokeWidth="1" />
                <rect x="57" y="65" width="66" height="47" rx="4" fill="#fffdf8" stroke="#d6d1c9" strokeWidth="1.5" />
                <path d="M64 73h52" stroke="#a91d38" strokeWidth="2" />
                <text x="90" y="83" textAnchor="middle" className="bottle-label-small">LIFELINE BLOOD</text>
                <text x="90" y="97" textAnchor="middle" className="bottle-label-type">BLOOD UNIT</text>
                <text x="90" y="107" textAnchor="middle" className="bottle-label-unit">450 ml</text>
                <path d="M53 37v82" stroke="#fff" strokeOpacity=".68" strokeWidth="4" strokeLinecap="round" />
                <path d="M127 47v72" stroke="#fff" strokeOpacity=".38" strokeWidth="2" strokeLinecap="round" />
                <path d="M122 119h5m-5 7h5m-5 7h5" stroke="#fff" strokeOpacity=".74" strokeWidth="1.5" strokeLinecap="round" />
                <path d="M80 235h20m-20 4h20" stroke="#d3e0df" strokeWidth="1" />
                <path d="M83 271v9h14v-9" fill="none" stroke="#c4d7d9" strokeWidth="5" />
                <path d="M87 279v5" stroke="#a71e39" strokeWidth="3" strokeLinecap="round" />
              </svg>
              <svg className="bottle-drop drop-one" viewBox="0 0 30 42" aria-hidden="true"><defs><linearGradient id="dropFillOne" x1="0" x2="1" y1="0" y2="1"><stop stopColor="#ff9a9f" /><stop offset=".38" stopColor="#e44759" /><stop offset="1" stopColor="#92142e" /></linearGradient></defs><path d="M15 1C12 8 2 19 2 27a13 13 0 0 0 26 0C28 19 18 8 15 1Z" fill="url(#dropFillOne)" /><path d="M10 24c-2 4-1 8 2 10" fill="none" stroke="#ffc1c2" strokeWidth="2" strokeLinecap="round" opacity=".72" /></svg>
              <svg className="bottle-drop drop-two" viewBox="0 0 30 42" aria-hidden="true"><defs><linearGradient id="dropFillTwo" x1="0" x2="1" y1="0" y2="1"><stop stopColor="#ff9a9f" /><stop offset=".38" stopColor="#e44759" /><stop offset="1" stopColor="#92142e" /></linearGradient></defs><path d="M15 1C12 8 2 19 2 27a13 13 0 0 0 26 0C28 19 18 8 15 1Z" fill="url(#dropFillTwo)" /><path d="M10 24c-2 4-1 8 2 10" fill="none" stroke="#ffc1c2" strokeWidth="2" strokeLinecap="round" opacity=".72" /></svg>
              <span className="bottle-splash" aria-hidden="true" />
              <span className="bottle-click-ring" aria-hidden="true" />
            </button>
            <p className="bottle-caption">Tap the bottle to send a drop of hope</p>
          </div>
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

function LoginPage({ onLogin, onBack, initialMode = "login", onModeChange, seedMode, adminCredentials, sessionExpired }) {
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
          : (await apiRequest(API_ENDPOINTS.auth.register, {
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
          : (await apiRequest(API_ENDPOINTS.auth.login, {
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
        {sessionExpired && <p className="login-notice" role="status">Your session expired. Sign in again to continue.</p>}
        {notice && <p className="login-notice" role="status">{notice}</p>}
        <form className="login-form" onSubmit={submitLogin}>
          {mode === "register" && (
            <>
              <label htmlFor="staff-name">Full name</label>
              <input
                id="staff-name"
                autoComplete="name"
                required
                minLength={2}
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
            pattern="[A-Za-z0-9_-]{3,32}"
            title="Use 3–32 letters, numbers, underscores, or hyphens."
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            placeholder="Enter your username"
          />
          <label htmlFor="admin-password">Password</label>
          <input
            id="admin-password"
            type="password"
            autoComplete={mode === "register" ? "new-password" : "current-password"}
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

function RecordsTable({ columns, rows, onEdit, onDelete }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>{columns.map((column) => <th key={column.key}>{column.label.toUpperCase()}</th>)}{onEdit && <th>DEMO ACTIONS</th>}</tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr key={row.id ?? rowIndex}>
              {columns.map((column) => (
                <td key={column.key}>{row[column.key] ?? "—"}</td>
              ))}
              {onEdit && <td className="local-record-actions">
                <button type="button" onClick={() => onEdit(row)}>Edit</button>
                <button type="button" onClick={() => onDelete(row)}>Delete</button>
              </td>}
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
        const result = await apiRequest(API_ENDPOINTS.pendingStaff);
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
        : (await apiRequest(API_ENDPOINTS.staffStatus(id), {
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
  const [editingRecordId, setEditingRecordId] = useState(null);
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

    apiRequest(`${API_ENDPOINTS.records(item.id)}?search=${encodeURIComponent(search)}`)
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
    setEditingRecordId(null);
    setFormOpen(true);
  }

  function openEditForm(row) {
    setError("");
    setNotice("");
    setEditingRecordId(row.id);
    setFormValues(Object.fromEntries(fields.map((field) => [field.key, row[field.key] ?? ""])));
    setFormOpen(true);
  }

  function closeRecordForm() {
    setError("");
    setFormOpen(false);
    setEditingRecordId(null);
  }

  async function submitRecord(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    const values = Object.fromEntries(fields.map((field) => [field.key, formValues[field.key] ?? ""]));
    try {
      if (seedMode) {
        if (editingRecordId === null) {
          addSeedRecord(item.id, values);
          setNotice("Record added to this browser’s offline data.");
        } else {
          updateSeedRecord(item.id, editingRecordId, values);
          setNotice("Local demo record updated.");
        }
      } else {
        const result = await apiRequest(API_ENDPOINTS.records(item.id), {
          method: "POST",
          body: JSON.stringify(values),
        });
        setNotice(result.message);
      }
      setFormOpen(false);
      setFormValues({});
      setEditingRecordId(null);
      setRefreshVersion((current) => current + 1);
      onRecordCreated();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  function removeLocalRecord(row) {
    if (!window.confirm(`Delete this local demo ${item.label.toLowerCase()} record?`)) return;
    setError("");
    setNotice("");
    try {
      deleteSeedRecord(item.id, row.id);
      setNotice("Local demo record deleted.");
      setRefreshVersion((current) => current + 1);
      onRecordCreated();
    } catch (requestError) {
      setError(requestError.message);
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
                    <h2>{editingRecordId === null ? "Add new record" : "Edit record"}</h2>
                    <p>{seedMode ? "Changes are saved in this browser only." : "Linked record IDs must already exist in the database."}</p>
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
            {!error && records.length > 0 && (
              <RecordsTable
                columns={columns}
                rows={records}
                onEdit={seedMode && role === "admin" ? openEditForm : undefined}
                onDelete={seedMode && role === "admin" ? removeLocalRecord : undefined}
              />
            )}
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

function NotFoundPage({ onHome, onBack }) {
  return (
    <main className="not-found-page">
      <section className="not-found-card">
        <span className="not-found-code">404</span>
        <p className="eyebrow">PAGE NOT FOUND</p>
        <h1>This page is outside the care network.</h1>
        <p>The address may have changed, or the page may no longer be available.</p>
        <div className="not-found-actions">
          <button className="primary-btn" onClick={onHome}>Return to home</button>
          <button className="landing-secondary" onClick={onBack}>Go back</button>
        </div>
      </section>
    </main>
  );
}

export default function App() {
  const [initialRoute] = useState(() => parseAppPath(window.location.pathname, managementPageIds));
  const [screen, setScreen] = useState(initialRoute.screen);
  const [loginMode, setLoginMode] = useState("login");
  const [activePage, setActivePage] = useState(initialRoute.page);
  const [notFound, setNotFound] = useState(initialRoute.notFound);
  const [menuOpen, setMenuOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [dashboardData, setDashboardData] = useState(null);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [dashboardError, setDashboardError] = useState("");
  const [apiStatusError, setApiStatusError] = useState("");
  const [dashboardRefresh, setDashboardRefresh] = useState(0);
  const currentPage = navigation.find((item) => item.id === activePage) ?? navigation[0];
  const screenRef = useRef(screen);
  const userRef = useRef(user);
  screenRef.current = screen;
  userRef.current = user;

  function setAppRoute(nextScreen, nextPage = activePage, replace = false) {
    const nextPath = getAppPath(nextScreen, nextPage);
    if (window.location.pathname !== nextPath) {
      const historyMethod = replace ? "replaceState" : "pushState";
      window.history[historyMethod]({}, "", nextPath);
    }
    if (nextScreen !== "login") setSessionExpired(false);
    setNotFound(false);
    setScreen(nextScreen);
    setActivePage(nextPage);
  }

  useEffect(() => {
    const handlePopState = () => {
      const route = parseAppPath(window.location.pathname, managementPageIds);
      if (route.screen === "dashboard" && !userRef.current) {
        setAppRoute("login", "dashboard", true);
        return;
      }
      setScreen(route.screen);
      setActivePage(route.page);
      setNotFound(route.notFound);
      setMenuOpen(false);
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => {
      if (screenRef.current !== "dashboard") return;
      setUser(null);
      setSessionExpired(true);
      setAppRoute("login", "dashboard", true);
    };
    window.addEventListener("lifeline:unauthorized", handleUnauthorized);
    return () => window.removeEventListener("lifeline:unauthorized", handleUnauthorized);
  }, []);

  useEffect(() => {
    if (notFound) return undefined;
    let active = true;
    if (seedDataMode) {
      try {
        const savedUser = getSeedSession();
        if (savedUser) {
          setUser(savedUser);
          setAppRoute("dashboard", activePage, true);
        } else if (screen === "dashboard") {
          setAppRoute("login", "dashboard", true);
        }
      } catch (error) {
        if (active) setApiStatusError(error.message);
      }
      return () => { active = false; };
    }

    apiRequest(API_ENDPOINTS.auth.session)
      .then((result) => {
        if (!active) return;
        setUser(result.user);
        setAppRoute("dashboard", activePage, true);
      })
      .catch((error) => {
        if (!active) return;
        if (error.status === 401 && screen === "dashboard") setAppRoute("login", "dashboard", true);
        else if (error.status !== 401) setApiStatusError(error.message);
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

    apiRequest(API_ENDPOINTS.dashboard)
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
    setSessionExpired(false);
    setApiStatusError("");
    setAppRoute("dashboard", "dashboard");
  }

  function handleRecordCreated() {
    setDashboardRefresh((current) => current + 1);
  }

  async function handleLogout() {
    try {
      if (seedDataMode) logoutSeedUser();
      else await apiRequest(API_ENDPOINTS.auth.logout, { method: "POST" });
    } catch (error) {
      setApiStatusError(error.message);
    } finally {
      setUser(null);
      setSessionExpired(false);
      setDashboardData(null);
      setAppRoute("landing", "dashboard");
    }
  }

  if (screen === "landing") {
    return (
      <LandingPage
        onLogin={() => { setLoginMode("login"); setAppRoute("login"); }}
        onRegister={() => { setLoginMode("register"); setAppRoute("login"); }}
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
        onBack={() => setAppRoute("landing")}
        onModeChange={setLoginMode}
        seedMode={seedDataMode}
        adminCredentials={seedAdminCredentials}
        sessionExpired={sessionExpired}
      />
    );
  }

  if (notFound || screen === "not-found") {
    return <NotFoundPage onHome={() => setAppRoute("landing", "dashboard", true)} onBack={() => window.history.back()} />;
  }

  function navigate(page) {
    setAppRoute("dashboard", page);
    setMenuOpen(false);
  }

  return (
    <>
      <aside className={`sidebar app-sidebar${menuOpen ? " open" : ""}`}>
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
      {menuOpen && <button className="nav-backdrop" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}

      <main className={`main${activePage === "dashboard" ? " dashboard-shell" : ""}`}>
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
