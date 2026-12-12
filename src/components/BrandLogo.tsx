import React from "react";
import type { AccentPaletteId, IconDesignId } from "../types/mylife";

export const ACCENT_PALETTES: Record<
  AccentPaletteId,
  {
    label: string;
    primary: string;
    secondary: string;
    tertiary: string;
    glowLeft: string;
    glowRight: string;
  }
> = {
  "neon-duo": {
    label: "Mint & Rose Studio",
    primary: "#4DE6C8",
    secondary: "#F43F7B",
    tertiary: "#B5A8F7",
    glowLeft: "rgba(56, 224, 240, 0.34)",
    glowRight: "rgba(244, 63, 123, 0.34)",
  },
  "cyan-blue": {
    label: "Electric Cyan",
    primary: "#1677FF",
    secondary: "#00D9FF",
    tertiary: "#7C9CFF",
    glowLeft: "rgba(22, 119, 255, 0.32)",
    glowRight: "rgba(0, 217, 255, 0.28)",
  },
  "emerald-mint": {
    label: "Aurora Mint",
    primary: "#10B981",
    secondary: "#34D399",
    tertiary: "#38BDF8",
    glowLeft: "rgba(16, 185, 129, 0.30)",
    glowRight: "rgba(56, 189, 248, 0.26)",
  },
  "lavender-indigo": {
    label: "Twilight Lavender",
    primary: "#8B5CF6",
    secondary: "#C4B5FD",
    tertiary: "#F472B6",
    glowLeft: "rgba(139, 92, 246, 0.30)",
    glowRight: "rgba(244, 114, 182, 0.26)",
  },
  "amber-coral": {
    label: "Solar Amber",
    primary: "#F59E0B",
    secondary: "#FB7185",
    tertiary: "#38BDF8",
    glowLeft: "rgba(245, 158, 11, 0.28)",
    glowRight: "rgba(251, 113, 133, 0.28)",
  },
};

export const ICON_DESIGNS: { id: IconDesignId; label: string }[] = [
  { id: "orbit", label: "Orbit Ring" },
  { id: "prism", label: "Check Arc" },
  { id: "pulse", label: "Pulse Wave" },
  { id: "shield", label: "Core Shield" },
  { id: "spark", label: "Star Node" },
];

interface BrandLogoProps {
  size?: number;
  design?: IconDesignId;
  palette?: AccentPaletteId;
  className?: string;
}

/**
 * Customizable flat 2D geometric brand mark for MyLife AI.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 34,
  design = "orbit",
  palette = "neon-duo",
  className = "",
}) => {
  const colors = ACCENT_PALETTES[palette] || ACCENT_PALETTES["neon-duo"];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <rect width="36" height="36" rx="11" fill="#182332" stroke="rgba(255,255,255,0.14)" />

      {design === "orbit" && (
        <>
          <circle cx="18" cy="18" r="8.5" stroke={colors.primary} strokeWidth="2.4" />
          <circle cx="18" cy="18" r="2.8" fill={colors.secondary} />
          <circle cx="25.5" cy="10.5" r="2" fill="#FFFFFF" />
        </>
      )}

      {design === "prism" && (
        <>
          {/* Clean minimalist dual-tone check + arc inspired by M.R.A. studio mark */}
          <path
            d="M11 19.5C11 14.8 14.8 11 19.5 11C23.5 11 26.8 13.8 27.6 17.6"
            stroke={colors.secondary}
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path
            d="M10.5 18.5L15.8 23.8L25.5 13.5"
            stroke={colors.primary}
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}

      {design === "pulse" && (
        <path
          d="M7 19H12L15 11L20.5 25L24 16H29"
          stroke={colors.primary}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {design === "shield" && (
        <>
          <path
            d="M18 8L26.5 11.5V17.5C26.5 22.8 22.8 26.8 18 28.5C13.2 26.8 9.5 22.8 9.5 17.5V11.5L18 8Z"
            stroke={colors.primary}
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          <circle cx="18" cy="18" r="3" fill={colors.secondary} />
        </>
      )}

      {design === "spark" && (
        <>
          <path
            d="M18 7.5L20.6 15.4L28.5 18L20.6 20.6L18 28.5L15.4 20.6L7.5 18L15.4 15.4L18 7.5Z"
            stroke={colors.primary}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle cx="18" cy="18" r="2.2" fill={colors.secondary} />
        </>
      )}
    </svg>
  );
};
