import React, { useId } from "react";

/**
 * LifeLine Brand Emblem:
 * Combines a medical blood-drop silhouette with a precision cross
 * in Burgundy, Rose Gold, Dusty Pink, Champagne, and Warm Cream.
 */
export default function BrandLogo({ theme = "dark" }) {
  const uid = useId().replace(/:/g, "");
  const isLight = theme === "light";

  return (
    <span className="ll-brand-mark" aria-hidden="true">
      <svg className="ll-brand-svg" viewBox="0 0 40 40" fill="none">
        <defs>
          <linearGradient id={`llDrop-${uid}`} x1="8" y1="4" x2="32" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={isLight ? "#C98F9F" : "#E8C8BD"} />
            <stop offset="48%" stopColor="#B98278" />
            <stop offset="100%" stopColor="#4A1D30" />
          </linearGradient>
          <linearGradient id={`llRim-${uid}`} x1="10" y1="6" x2="30" y2="34" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#E8C8BD" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#B98278" stopOpacity="0.35" />
          </linearGradient>
        </defs>
        <path
          d="M20 4.5C16.2 10.6 9.5 17.7 9.5 24.2C9.5 30.2 14.2 35 20 35C25.8 35 30.5 30.2 30.5 24.2C30.5 17.7 23.8 10.6 20 4.5Z"
          fill={`url(#llDrop-${uid})`}
          stroke={`url(#llRim-${uid})`}
          strokeWidth="1.4"
        />
        <path
          d="M20 17.5V27.5M15 22.5H25"
          stroke={isLight ? "#F6EFE7" : "#FFF9F4"}
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <circle cx="15.2" cy="18.2" r="1.4" fill="#E8C8BD" fillOpacity="0.7" />
      </svg>
    </span>
  );
}
