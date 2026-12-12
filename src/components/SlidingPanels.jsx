import React, { useEffect } from "react";

/**
 * Slide-in right detail drawer for inspecting a record without leaving the current table state.
 */
export function RecordDetailDrawer({ open, title, eyebrow = "RECORD DETAILS", fields = [], onClose, footerActions = null }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <>
      <div className="ll-drawer-backdrop" onClick={onClose} aria-hidden="true" />
      <aside className="ll-drawer" role="dialog" aria-modal="true" aria-label={title}>
        <div className="ll-drawer-header">
          <div>
            <p className="ll-drawer-eyebrow">{eyebrow}</p>
            <h2 className="ll-drawer-title">{title}</h2>
          </div>
          <button className="ll-drawer-close" type="button" onClick={onClose} aria-label="Close detail panel">
            ✕
          </button>
        </div>
        <div className="ll-drawer-body">
          {fields.map((field) => (
            <div className="ll-drawer-field" key={field.label}>
              <span>{field.label}</span>
              <strong>{field.value ?? "—"}</strong>
            </div>
          ))}
        </div>
        <div className="ll-drawer-footer">
          {footerActions}
          <button className="secondary-btn" type="button" onClick={onClose}>
            Close
          </button>
        </div>
      </aside>
    </>
  );
}

/**
 * Top-right sliding notification toast stack.
 */
export function ToastStack({ toasts = [], onDismiss }) {
  if (toasts.length === 0) return null;
  return (
    <div className="ll-toast-stack" role="status" aria-live="polite">
      {toasts.map((toast) => (
        <div className="ll-toast-item" key={toast.id}>
          <span className="ll-toast-dot" aria-hidden="true" />
          <span>{toast.message}</span>
          <button
            className="ll-toast-dismiss"
            type="button"
            aria-label="Dismiss notification"
            onClick={() => onDismiss(toast.id)}
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}
