import React from "react";

interface FinAnsLogoProps {
  className?: string;
  size?: number;
  strokeWidth?: number;
}

export function FinAnsLogo({ className = "", size = 36, strokeWidth = 7.5 }: FinAnsLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 transition-transform ${className}`}
      id="fin-ans-flow-logo"
    >
      {/* Outer rounded rect container matching the uploaded design */}
      <rect
        x="7"
        y="7"
        width="86"
        height="86"
        rx="18"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        className="text-white"
        fill="transparent"
      />
      {/* Stylized slanted Double-Bar F/T symbol */}
      <g stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
        {/* Top main horizontal bar */}
        <line x1="26" y1="26" x2="74" y2="26" />
        
        {/* Second parallel horizontal bar */}
        <line x1="26" y1="38" x2="68" y2="38" />
        
        {/* Slanted vertical stem */}
        <line x1="48" y1="26" x2="32" y2="74" />
        
        {/* Lower crossbar intersecting the stem */}
        <line x1="21" y1="53" x2="48" y2="53" />
      </g>
    </svg>
  );
}
