import React, { memo } from "react";

function SettingsPage({
  theme,
  onToggleTheme,
  sidebarCollapsed,
  onToggleSidebar,
  user,
  seedMode,
  onNavigate,
}) {
  return (
    <section className="page active">
      <div className="page-heading">
        <div>
          <p className="eyebrow">PREFERENCES</p>
          <h1>Settings</h1>
          <p className="muted">Manage appearance, navigation layout, and workspace session details.</p>
        </div>
        <div className="page-heading-actions">
          <button type="button" className="secondary-btn page-back-button" onClick={() => onNavigate("dashboard")}>
            <span aria-hidden="true">←</span> Back to dashboard
          </button>
        </div>
      </div>

      <div className="ll-settings-grid">
        <article className="panel ll-surface-card ll-settings-card">
          <h3>Appearance &amp; Theme</h3>
          <p className="muted">Switch between Deep Burgundy (Dark) and Warm Cream (Light) modes. Saved automatically.</p>
          <div className="ll-settings-row">
            <div>
              <strong>Active Color Theme</strong>
              <small>{theme === "dark" ? "Deep Burgundy & Rose Gold (Dark)" : "Warm Cream & Burgundy (Light)"}</small>
            </div>
            <button type="button" className="primary-btn" onClick={onToggleTheme}>
              Switch to {theme === "dark" ? "Light" : "Dark"} Mode
            </button>
          </div>
        </article>

        <article className="panel ll-surface-card ll-settings-card">
          <h3>Navigation Layout</h3>
          <p className="muted">Control whether the desktop sidebar starts expanded or in compact icon-only mode.</p>
          <div className="ll-settings-row">
            <div>
              <strong>Desktop Sidebar</strong>
              <small>{sidebarCollapsed ? "Collapsed (Icon-only with tooltips)" : "Expanded (Full labels)"}</small>
            </div>
            <button type="button" className="secondary-btn" onClick={onToggleSidebar}>
              {sidebarCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
            </button>
          </div>
        </article>

        <article className="panel ll-surface-card ll-settings-card">
          <h3>Account &amp; Workspace</h3>
          <p className="muted">Current signed-in operator and database connection mode.</p>
          <div className="ll-settings-meta">
            <div>
              <span>Signed in as</span>
              <strong>{user?.fullName ?? "Staff member"}</strong>
            </div>
            <div>
              <span>Role</span>
              <strong>{user?.role === "admin" ? "Administrator" : "Blood Bank Staff"}</strong>
            </div>
            <div>
              <span>Data Source</span>
              <strong>{seedMode ? "Offline Seed Data (Local)" : "MySQL Connected"}</strong>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}

export default memo(SettingsPage);
