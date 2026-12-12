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
import ReflectiveCard from "./ReflectiveCard.jsx";
import CircularCarousel from "./CircularCarousel.jsx";
import FoldText from "./FoldText.jsx";

const HeartScene = lazy(() => import("./HeartScene.jsx"));
const GhostFibers = lazy(() => import("./GhostFibers.jsx"));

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

const capabilitySurface = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 8 8'%3E%3Crect width='8' height='8' fill='%232b0e19'/%3E%3C/svg%3E";
const capabilityItems = [
  {
    src: capabilitySurface,
    title: "Donor management",
    alt: "Donor management. Keep donor profiles easy to find and update when teams need a clear view.",
    category: "01 / PEOPLE",
    description: "Keep donor profiles easy to find and update when teams need a clear view.",
    icon: <svg viewBox="0 0 48 48"><circle cx="18" cy="15" r="6"/><circle cx="32" cy="18" r="5"/><path d="M6 37c0-7 5-12 12-12s12 5 12 12M28 28c6-2 13 2 14 9M36 8c4 0 7 3 7 7 0 3-3 5-7 8-4-3-7-5-7-8 0-4 3-7 7-7Z"/></svg>,
  },
  {
    src: capabilitySurface,
    title: "Blood stock",
    alt: "Blood stock. Review blood group inventory and recorded units in one organized place.",
    category: "02 / SUPPLY",
    description: "Review blood group inventory and recorded units in one organized place.",
    icon: <svg viewBox="0 0 48 48"><path d="M16 6h16v5l3 4v24a3 3 0 0 1-3 3H16a3 3 0 0 1-3-3V15l3-4V6Z"/><path d="M13 18h22M18 27h12M18 33h12M24 20c-3 4-4 6-4 8a4 4 0 0 0 8 0c0-2-1-4-4-8Z"/></svg>,
  },
  {
    src: capabilitySurface,
    title: "Requests & transactions",
    alt: "Requests and transactions. Follow blood requests and related activity through a shared record.",
    category: "03 / COORDINATION",
    description: "Follow blood requests and related activity through a shared record.",
    icon: <svg viewBox="0 0 48 48"><path d="M11 8h19l7 7v25H11zM30 8v8h7M17 23h12M17 29h9M27 35h12m-5-5 5 5-5 5"/></svg>,
  },
  {
    src: capabilitySurface,
    title: "Hospitals & staff",
    alt: "Hospitals and staff. Keep hospital, doctor, and staff information connected to the workflow.",
    category: "04 / CARE TEAMS",
    description: "Keep hospital, doctor, and staff information connected to the workflow.",
    icon: <svg viewBox="0 0 48 48"><path d="M8 41V14h32v27M5 41h38M19 14V7h10v7M18 23h4m8 0h4M18 31h4m8 0h4M22 41V35h5v6M24 17v8m-4-4h8"/></svg>,
  },
  {
    src: capabilitySurface,
    title: "Appointments",
    alt: "Appointments. Make upcoming appointments visible so teams can plan the next step.",
    category: "05 / FOLLOW-UP",
    description: "Make upcoming appointments visible so teams can plan the next step.",
    icon: <svg viewBox="0 0 48 48"><rect x="8" y="11" width="32" height="29" rx="4"/><path d="M8 19h32M16 7v8m16-8v8M16 26h6m5 0h5M16 33h5"/><circle cx="33" cy="33" r="6"/><path d="m31 33 1.5 1.5L35 31"/></svg>,
  },
  {
    src: capabilitySurface,
    title: "Blood tests",
    alt: "Blood tests. Organize test records alongside the rest of the blood bank operation.",
    category: "06 / OVERSIGHT",
    description: "Organize test records alongside the rest of the blood bank operation.",
    icon: <svg viewBox="0 0 48 48"><path d="M17 7h14M20 7v20l-7 11a3 3 0 0 0 3 5h16a3 3 0 0 0 3-5l-7-11V7M17 33h14M19 37h10M24 20c-3 4-4 6-4 8a4 4 0 0 0 8 0c0-2-1-4-4-8Z"/></svg>,
  },
].map((item) => ({
  ...item,
  content: (
    <article className="capability-carousel-card">
      <div className="capability-carousel-icon" aria-hidden="true">{item.icon}</div>
      <span className="capability-carousel-category">{item.category}</span>
      <h3>{item.title}</h3>
      <p>{item.description}</p>
    </article>
  ),
}));

function ThemeToggle({ theme, onToggle }) {
  const isDark = theme === "dark";
  return (
    <button className="theme-toggle" type="button" onClick={onToggle} aria-label={`Switch to ${isDark ? "light" : "dark"} theme`} aria-pressed={isDark}>
      <span className="theme-toggle-icon" aria-hidden="true">{isDark ? "☾" : "☼"}</span>
      <span>{isDark ? "Dark" : "Light"}</span>
    </button>
  );
}

function LandingPage({ onLogin, onRegister, apiStatusError, seedMode, theme, onToggleTheme }) {
  const landingRef = useRef(null);
  const [bottleClicked, setBottleClicked] = useState(false);

  useEffect(() => {
    const root = landingRef.current;
    if (!root) return undefined;
    const targets = root.querySelectorAll(
      "#how-it-helps article, .landing-donation, .landing-impact .impact-copy, .impact-points > div, .capabilities-heading, .capability-grid article, .workflow-heading, .workflow-steps .workflow-reflective-card, .landing-details, .landing-cta",
    );
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
      targets.forEach((target) => target.classList.add("landing-reveal-visible"));
      return undefined;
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
      } else if (target.matches(".workflow-steps .workflow-reflective-card")) {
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
    return () => observer.disconnect();
  }, []);

  return (
    <div className="public-page" ref={landingRef}>
      <div className="landing-particle-flow" aria-hidden="true">
        <Suspense fallback={null}>
          <GhostFibers
            className="landing-ghost-fibers"
            glowColor={theme === "dark" ? "#8f1d38" : "#a82b46"}
            lineColor={theme === "dark" ? "#e15a72" : "#b51f3b"}
            secondaryColor={theme === "dark" ? "#380d1a" : "#edd0d6"}
            layers={3}
            waves={1.1}
            twist={1.2}
            threads={72}
            fiberStyle="dots"
            depthOfField={0.85}
            hoverEffect="focus"
            intro
            mouseInteraction
            speed={0.24}
            flow={0.35}
            particles={0.32}
            glow={0.85}
            brightness={0.9}
            vignette={0.42}
            lightMode={theme === "light"}
          />
        </Suspense>
      </div>
      <header className="public-header">
        <a className="brand public-brand" href="#home" aria-label="LifeLine home">
          <span className="brand-icon" aria-hidden="true">✚</span>
          <span><strong>LifeLine</strong><small>Blood Bank System</small></span>
        </a>
        <div className="public-header-actions">
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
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
            <h1 className="landing-headline">
              <FoldText
                text={"Keep life\nflowing."}
                className="landing-fold-text"
                splitBy="char"
                foldStyle="paper"
                hinge="top"
                trigger="mount"
                foldAngle={108}
                duration={0.72}
                stagger={0.035}
                ease="power3.out"
                fontSize="inherit"
                fontWeight={800}
                color="currentColor"
                perspective={900}
                creaseShading={0.38}
                hoverRefold
                refoldRadius={150}
                refoldAngle={20}
              />
            </h1>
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
        <section className="landing-highlights" id="how-it-helps" aria-labelledby="landing-highlights-title">
          <h2 className="landing-highlights-title" id="landing-highlights-title">How LifeLine helps</h2>
          <article><span className="highlight-icon">♡</span><h2>People at the heart</h2><p>Keep donor and care-team records organized in one place.</p></article>
          <article><span className="highlight-icon">▤</span><h2>Know what is available</h2><p>See blood inventory by group and support timely coordination.</p></article>
          <article><span className="highlight-icon">⇧</span><h2>Move care forward</h2><p>Keep requests visible so teams can coordinate the next step.</p></article>
          <article><span className="highlight-icon">↻</span><h2>Keep teams aligned</h2><p>Share donor, inventory, and request updates in one clear view.</p></article>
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
              <span className="bottle-splash" aria-hidden="true" />
              <span className="bottle-click-ring" aria-hidden="true" />
            </button>
            <svg className="donation-heart" viewBox="0 0 120 112" aria-hidden="true">
              <defs>
                <clipPath id="heartFillClip"><path d="M60 105 13 59C-7 37 8 5 34 5c12 0 21 7 26 17C65 12 74 5 86 5c26 0 41 32 21 54z" /></clipPath>
                <linearGradient id="heartBlood" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#ff7885" /><stop offset="1" stopColor="#a71836" /></linearGradient>
              </defs>
              <path className="heart-base" d="M60 105 13 59C-7 37 8 5 34 5c12 0 21 7 26 17C65 12 74 5 86 5c26 0 41 32 21 54z" />
              <g clipPath="url(#heartFillClip)"><rect className="heart-blood-fill" x="0" y="112" width="120" height="112" fill="url(#heartBlood)" /><path className="heart-blood-glint" d="M8 66q52 10 104 0" /></g>
              <path className="heart-outline" d="M60 105 13 59C-7 37 8 5 34 5c12 0 21 7 26 17C65 12 74 5 86 5c26 0 41 32 21 54z" />
            </svg>
            <svg className="blood-route" viewBox="0 0 400 390" preserveAspectRatio="none" aria-hidden="true">
              <defs><linearGradient id="tubeBlood" x1="0" x2="1"><stop stopColor="#a71d39" /><stop offset=".5" stopColor="#e34b60" /><stop offset="1" stopColor="#a71d39" /></linearGradient></defs>
              <path className="tube-shadow" d="M145 282 C178 282 178 326 220 326 S257 264 297 264" />
              <path className="tube-glass" d="M145 282 C178 282 178 326 220 326 S257 264 297 264" />
              <path className="tube-flow" d="M145 282 C178 282 178 326 220 326 S257 264 297 264" />
            </svg>
            <span className="travel-drop travel-drop-one" aria-hidden="true"><svg viewBox="0 0 32 42"><path className="drop-shape" d="M16 2C13 8 4 19 4 27a12 12 0 0 0 24 0C28 19 19 8 16 2Z"/><path className="drop-shine" d="M10 25c-1 4 0 7 3 9"/></svg></span>
            <span className="travel-drop travel-drop-two" aria-hidden="true"><svg viewBox="0 0 32 42"><path className="drop-shape" d="M16 2C13 8 4 19 4 27a12 12 0 0 0 24 0C28 19 19 8 16 2Z"/><path className="drop-shine" d="M10 25c-1 4 0 7 3 9"/></svg></span>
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
          <div className="capability-carousel-shell">
            <CircularCarousel
              items={capabilityItems}
              ariaLabel="LifeLine capabilities"
              className="capability-carousel"
              preset="orbit"
              intro="rise"
              cardWidth={330}
              aspectRatio={1.3}
              gap={34}
              speed={8}
              pauseOnHover
              depthFade={0.42}
              fadeColor={theme === "dark" ? "#18070d" : "#f3f0e8"}
              cornerRadius={18}
            />
          </div>
        </section>
        <section className="landing-workflow" aria-labelledby="workflow-title">
          <div className="workflow-heading">
            <p className="eyebrow">A SIMPLE, CONNECTED FLOW</p>
            <h2 id="workflow-title">Keep the next step in view.</h2>
            <p>Bring related records together so staff can follow routine coordination from one stage to the next.</p>
          </div>
          <div className="workflow-steps">
            <ReflectiveCard className="workflow-reflective-card" width="100%" height={275} radius={22} theme={theme} tint="#ff7184" metalness={0.82} roughness={0.3} blurStrength={6} grayscale={0.12} warp={0.72} shine={1} bevel={3} glare={0.58} tiltStrength={12} intro>
              <span className="workflow-number">01</span><div className="workflow-symbol"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 8.8c0 5.1-8.8 11-8.8 11s-8.8-5.9-8.8-11a4.7 4.7 0 0 1 8.8-2.3 4.7 4.7 0 0 1 8.8 2.3Z" /></svg></div><h3>Connect people</h3><p>Start with donor, hospital, doctor, and staff information that teams can find when they need it.</p>
            </ReflectiveCard>
            <ReflectiveCard className="workflow-reflective-card" width="100%" height={275} radius={22} theme={theme} tint="#69d3c6" metalness={0.82} roughness={0.3} blurStrength={6} grayscale={0.12} warp={0.72} shine={1} bevel={3} glare={0.58} tiltStrength={12} intro>
              <span className="workflow-number">02</span><div className="workflow-symbol"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg></div><h3>Record activity</h3><p>Keep donation, blood test, and appointment details organized alongside the relevant records.</p>
            </ReflectiveCard>
            <ReflectiveCard className="workflow-reflective-card" width="100%" height={275} radius={22} theme={theme} tint="#f6a38b" metalness={0.82} roughness={0.3} blurStrength={6} grayscale={0.12} warp={0.72} shine={1} bevel={3} glare={0.58} tiltStrength={12} intro>
              <span className="workflow-number">03</span><div className="workflow-symbol"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9" /></svg></div><h3>Coordinate requests</h3><p>Review requests, inventory, and transactions to help staff manage the next action.</p>
            </ReflectiveCard>
            <ReflectiveCard className="workflow-reflective-card" width="100%" height={275} radius={22} theme={theme} tint="#82bddb" metalness={0.82} roughness={0.3} blurStrength={6} grayscale={0.12} warp={0.72} shine={1} bevel={3} glare={0.58} tiltStrength={12} intro>
              <span className="workflow-number">04</span><div className="workflow-symbol"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6" /><circle cx="12" cy="12" r="10" /></svg></div><h3>Follow through</h3><p>Keep appointments and test records visible as care needs move forward.</p>
            </ReflectiveCard>
          </div>
        </section>
        <section className="landing-details" aria-label="LifeLine at a glance">
          <div className="landing-details-copy"><div><span className="details-mark">L</span><div><h2>Made for everyday blood bank operations</h2><p>Move between a clear dashboard and focused records for donors, recipients, hospitals, blood banks, stock, donations, requests, transactions, doctors, staff, tests, and appointments.</p></div></div>
            <button className="landing-secondary" onClick={onLogin}>Explore the staff portal <span aria-hidden="true">→</span></button>
          </div>
          <div className="ecg-machine" role="img" aria-label="Illustration of an ECG machine with an animated rhythm trace">
            <div className="ecg-machine-body">
              <div className="ecg-screen">
                <svg className="monitor-trace" viewBox="0 0 180 46" preserveAspectRatio="none" aria-hidden="true">
                  <path className="monitor-gridline" d="M0 8H180M0 15H180M0 23H180M0 31H180M0 38H180M15 0V46M30 0V46M45 0V46M60 0V46M75 0V46M90 0V46M105 0V46M120 0V46M135 0V46M150 0V46M165 0V46" />
                  <path className="monitor-grid-major" d="M0 0V46M45 0V46M90 0V46M135 0V46M180 0V46M0 23H180" />
                  <g className="ecg-pattern ecg-pattern-a"><g className="ecg-scroll">
                    <path className="monitor-ecg" d="M0 23H8c4 0 5-5 9-5s5 5 9 5h8l4 3 4-19 6 32 6-20 4 4h12c4 0 5-5 9-5s5 5 9 5h8l4 3 4-19 6 32 6-20 4 4h12c4 0 5-5 9-5s5 5 9 5h8l4 3 4-19 6 32 6-20 4 4h13" />
                    <path className="monitor-ecg" transform="translate(180 0)" d="M0 23H8c4 0 5-5 9-5s5 5 9 5h8l4 3 4-19 6 32 6-20 4 4h12c4 0 5-5 9-5s5 5 9 5h8l4 3 4-19 6 32 6-20 4 4h12c4 0 5-5 9-5s5 5 9 5h8l4 3 4-19 6 32 6-20 4 4h13" />
                  </g></g>
                  <g className="ecg-pattern ecg-pattern-b"><g className="ecg-scroll">
                    <path className="monitor-ecg" d="M0 23H5c3 0 4-4 7-4s4 4 7 4h4l3 3 3-15 5 24 5-16 4 4h7c3 0 4-4 7-4s4 4 7 4h4l3 3 3-15 5 24 5-16 4 4h7c3 0 4-4 7-4s4 4 7 4h4l3 3 3-15 5 24 5-16 4 4h7c3 0 4-4 7-4s4 4 7 4h4l3 3 3-15 5 24 5-16 4 4h7" />
                    <path className="monitor-ecg" transform="translate(180 0)" d="M0 23H5c3 0 4-4 7-4s4 4 7 4h4l3 3 3-15 5 24 5-16 4 4h7c3 0 4-4 7-4s4 4 7 4h4l3 3 3-15 5 24 5-16 4 4h7c3 0 4-4 7-4s4 4 7 4h4l3 3 3-15 5 24 5-16 4 4h7c3 0 4-4 7-4s4 4 7 4h4l3 3 3-15 5 24 5-16 4 4h7" />
                  </g></g>
                  <g className="ecg-pattern ecg-pattern-c"><g className="ecg-scroll">
                    <path className="monitor-ecg" d="M0 23H17c5 0 6-5 11-5s6 5 11 5h16l4 3 4-18 6 31 6-19 5 3h20c5 0 6-5 11-5s6 5 11 5h16l4 3 4-18 6 31 6-19 5 3h20c5 0 6-5 11-5s6 5 11 5h5" />
                    <path className="monitor-ecg" transform="translate(180 0)" d="M0 23H17c5 0 6-5 11-5s6 5 11 5h16l4 3 4-18 6 31 6-19 5 3h20c5 0 6-5 11-5s6 5 11 5h16l4 3 4-18 6 31 6-19 5 3h20c5 0 6-5 11-5s6 5 11 5h5" />
                  </g></g>
                </svg>
              </div>
            </div>
          </div>
        </section>
        <section className="landing-cta">
          <div><p className="eyebrow">CARE WORKS BETTER TOGETHER</p><h2>Make every connection count.</h2><p>Sign in to your staff workspace and help keep the flow of care moving.</p></div>
          <button className="primary-btn" onClick={onLogin}>Enter the staff portal <span aria-hidden="true">→</span></button>
        </section>
        <section className="landing-contact-panel" aria-labelledby="landing-contact-title">
          <div className="landing-contact-intro">
            <p className="eyebrow">CONTACT</p>
            <h2 id="landing-contact-title">Get in touch</h2>
            <p>We’re happy to help.</p>
          </div>
          <div className="landing-contact-grid">
            <a className="landing-contact-card" href="mailto:hello@lifeline.example">
              <span className="landing-contact-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></svg></span>
              <span><small>EMAIL</small><strong>hello@lifeline.example</strong></span>
            </a>
            <a className="landing-contact-card" href="tel:+910000000000">
              <span className="landing-contact-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7 3H4a1 1 0 0 0-1 1c0 9.4 7.6 17 17 17a1 1 0 0 0 1-1v-3l-5-2-2 3a14 14 0 0 1-7-7l3-2-2-5Z"/></svg></span>
              <span><small>PHONE</small><strong>+91 00000 00000</strong></span>
            </a>
            <div className="landing-contact-card landing-contact-address">
              <span className="landing-contact-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg></span>
              <span><small>ADDRESS</small><strong>LifeLine Demo Center<br />Mumbai, Maharashtra 400001</strong></span>
            </div>
          </div>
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
          <button className={`stat-card stat-${stat.color}`} key={stat.label} type="button" onClick={() => onNavigate(({ donors: "donors", banks: "blood_banks", units: "blood_stock", requests: "blood_request" })[stat.key])} aria-label={`Open ${stat.label.toLowerCase()} records`}>
            <div className="stat-top">
              <span>{stat.label}</span>
              <span className={`stat-icon ${stat.color}`} aria-hidden="true">{stat.icon}</span>
            </div>
            <h2>{dashboardLoading ? "…" : dashboardData?.stats?.[stat.key] ?? "—"}</h2>
            <small className={stat.label === "Total Donors" ? "positive" : ""}>{stat.note}</small>
          </button>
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
            {(dashboardData?.stock ?? []).map((stock, stockIndex) => {
              const group = stock.group ?? stock.bloodGroup;
              return (
                <div
                  className="stock-row"
                  key={group}
                  style={{ animationDelay: `${Math.min(stockIndex * 90, 540)}ms` }}
                  onPointerMove={(event) => {
                    const bounds = event.currentTarget.getBoundingClientRect();
                    const tilt = ((event.clientX - bounds.left) / bounds.width - 0.5) * 14;
                    event.currentTarget.style.setProperty("--liquid-tilt", `${tilt.toFixed(1)}deg`);
                  }}
                  onPointerLeave={(event) => event.currentTarget.style.setProperty("--liquid-tilt", "0deg")}
                >
                  <b>{group}</b>
                  <div className="stock-visual">
                    <span className="stock-bottle" aria-hidden="true" title={`${stock.units} units`}>
                      <i style={{ height: `${(Number(stock.units) / maxUnits) * 100}%` }} />
                    </span>
                  </div>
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
          {rows.map((donor, rowIndex) => (
            <tr key={donor.phone} style={{ animationDelay: `${Math.min(rowIndex * 45, 900)}ms` }}>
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
            <tr key={row.id ?? rowIndex} style={{ animationDelay: `${Math.min(rowIndex * 45, 900)}ms` }}>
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

function ManagementPage({ item, role, seedMode, onRecordCreated, onNavigate }) {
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
        <div className="page-heading-actions">
          <button className="secondary-btn page-back-button" type="button" onClick={() => onNavigate("dashboard")}>
            <span aria-hidden="true">←</span> Back to dashboard
          </button>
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
  const [theme, setTheme] = useState(() => {
    try { return window.localStorage.getItem("lifeline-theme") === "light" ? "light" : "dark"; }
    catch { return "dark"; }
  });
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

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { window.localStorage.setItem("lifeline-theme", theme); } catch { /* Theme still works for this session. */ }
  }, [theme]);

  function toggleTheme() {
    setTheme((current) => current === "dark" ? "light" : "dark");
  }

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
        theme={theme}
        onToggleTheme={toggleTheme}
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
            <ThemeToggle theme={theme} onToggle={toggleTheme} />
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
              onNavigate={navigate}
            />}
      </main>
    </>
  );
}
