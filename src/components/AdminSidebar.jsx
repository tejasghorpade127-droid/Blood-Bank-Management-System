import React, { memo, useEffect } from "react";
import BrandLogo from "./BrandLogo.jsx";

/**
 * Collapsible administrative sidebar for desktop and slide-out drawer for mobile.
 * Preserves all existing routes while organizing modules into clear operational groups.
 */
function AdminSidebar({
  navigation,
  activePage,
  collapsed,
  onToggleCollapse,
  menuOpen,
  onCloseMenu,
  onNavigate,
  onLogout,
  user,
  theme,
  seedMode,
  alertCount = 0,
}) {
  // Close mobile drawer on Escape key and lock background body scroll while open
  useEffect(() => {
    if (!menuOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onCloseMenu();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen, onCloseMenu]);

  const isAdmin = user?.role === "admin";
  const visibleItems = navigation.filter((item) => !item.adminOnly || isAdmin);

  let lastGroup = null;

  return (
    <>
      <aside
        className={`sidebar app-sidebar${collapsed ? " is-collapsed" : ""}${menuOpen ? " open" : ""}`}
        aria-label="Administrative navigation"
      >
        <div className="sidebar-header">
          <div className="brand">
            <BrandLogo theme={theme} />
            <div className="brand-copy">
              <strong>LifeLine</strong>
              <small>Blood Bank System</small>
            </div>
          </div>
          <button
            type="button"
            className="sidebar-collapse-btn"
            onClick={onToggleCollapse}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              {collapsed ? (
                <path d="M7.5 4.5 13 10l-5.5 5.5" />
              ) : (
                <path d="M12.5 4.5 7 10l5.5 5.5" />
              )}
            </svg>
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Primary modules">
          {visibleItems.map((item) => {
            const showGroup = item.group && item.group !== lastGroup;
            if (item.group) lastGroup = item.group;
            const isActive = activePage === item.id;
            const showBadge = item.id === "notifications" && alertCount > 0;

            return (
              <React.Fragment key={item.id}>
                {showGroup && (
                  <p className="menu-label" aria-hidden={collapsed}>
                    {item.group}
                  </p>
                )}
                <button
                  type="button"
                  className={`nav-link${isActive ? " active" : ""}`}
                  aria-current={isActive ? "page" : undefined}
                  aria-label={item.label}
                  data-tooltip={collapsed ? item.label : undefined}
                  title={collapsed ? item.label : undefined}
                  onClick={() => onNavigate(item.id)}
                >
                  <span className="nav-active-bar" aria-hidden="true" />
                  <span className="nav-icon" aria-hidden="true">{item.icon}</span>
                  <span className="nav-label">{item.label}</span>
                  {showBadge && (
                    <span className="nav-badge" aria-label={`${alertCount} active alerts`}>
                      {alertCount}
                    </span>
                  )}
                </button>
              </React.Fragment>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-bottom" title={collapsed ? (seedMode ? "Offline seed data" : "MySQL connected") : undefined}>
            <span className="sidebar-status">
              <i aria-hidden="true" />
              <span className="sidebar-status-text">SYSTEM STATUS</span>
            </span>
            <b className="sidebar-status-value">{seedMode ? "Offline seed data" : "MySQL connected"}</b>
          </div>

          <button
            type="button"
            className="sidebar-logout-btn"
            onClick={onLogout}
            aria-label="Log out"
            data-tooltip={collapsed ? "Log out" : undefined}
            title={collapsed ? "Log out" : undefined}
          >
            <span className="nav-icon" aria-hidden="true">⎋</span>
            <span className="nav-label">Log out</span>
          </button>
        </div>
      </aside>

      {menuOpen && (
        <button
          type="button"
          className="nav-backdrop"
          aria-label="Close navigation menu"
          onClick={onCloseMenu}
        />
      )}
    </>
  );
}

export default memo(AdminSidebar);
