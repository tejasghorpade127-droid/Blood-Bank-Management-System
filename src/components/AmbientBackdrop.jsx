import React, { memo } from "react";

/**
 * Layered ambient background system combining soft radial gradients
 * and subtle medical geometry. Supports staticMode on dashboard views
 * to avoid continuous compositing overhead during scrolling and chart interaction.
 */
function AmbientBackdrop({ local = false, showWave = true, staticMode = false }) {
  return (
    <div
      className={`ll-ambient-backdrop${local ? " ll-ambient-backdrop--local" : ""}${staticMode ? " ll-ambient-backdrop--static" : ""}`}
      aria-hidden="true"
    >
      <div className="ll-ambient-gradient" />
      <div className="ll-ambient-orb ll-ambient-orb--rose" />
      <div className="ll-ambient-orb ll-ambient-orb--pink" />
      <div className="ll-ambient-orb ll-ambient-orb--champagne" />
      <div className="ll-blood-cells">
        <span className="ll-blood-cell ll-blood-cell--1" />
        <span className="ll-blood-cell ll-blood-cell--2" />
        <span className="ll-blood-cell ll-blood-cell--3" />
        <span className="ll-blood-cell ll-blood-cell--4" />
      </div>
      {showWave && (
        <svg className="ll-ambient-wave" viewBox="0 0 1440 180" preserveAspectRatio="none">
          <defs>
            <linearGradient id="llWaveStroke" x1="0" x2="1" y1="0" y2="0">
              <stop offset="0%" stopColor="#B98278" stopOpacity="0" />
              <stop offset="30%" stopColor="#E8C8BD" stopOpacity="0.65" />
              <stop offset="65%" stopColor="#C98F9F" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#B98278" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M0 118 Q 180 86, 360 116 T 720 112 L 758 112 L 774 62 L 792 146 L 808 92 L 822 114 L 900 114 Q 1160 142, 1440 104"
            fill="none"
            stroke="url(#llWaveStroke)"
            strokeWidth="1.8"
          />
        </svg>
      )}
    </div>
  );
}

export default memo(AmbientBackdrop);
