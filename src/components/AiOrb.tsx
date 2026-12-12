import React from "react";
import type { OrbState } from "../types/mylife";

interface AiOrbProps {
  state: OrbState;
  audioLevel?: number; // 0-100
  size?: "sm" | "md" | "lg";
  hideLabel?: boolean;
  onClick?: () => void;
  label?: string;
}

const STATE_CONFIG: Record<
  OrbState,
  {
    statusLabel: string;
    coreGradient: string;
    ringColor: string;
    glowShadow: string;
    ringClass: string;
  }
> = {
  idle: {
    statusLabel: "Standby · Tap to speak",
    coreGradient: "from-[#1677FF] via-[#0B4FD6] to-[#050B18]",
    ringColor: "border-[#00D9FF]/45",
    glowShadow: "shadow-[0_0_45px_rgba(22,119,255,0.35)]",
    ringClass: "animate-orb-spin",
  },
  listening: {
    statusLabel: "Listening for command",
    coreGradient: "from-[#00D9FF] via-[#1677FF] to-[#0B1530]",
    ringColor: "border-[#00D9FF]",
    glowShadow: "shadow-[0_0_65px_rgba(0,217,255,0.55)]",
    ringClass: "animate-orb-spin-fast",
  },
  processing: {
    statusLabel: "Reasoning & processing",
    coreGradient: "from-[#38BDF8] via-[#1677FF] to-[#1E3A8A]",
    ringColor: "border-[#38BDF8]",
    glowShadow: "shadow-[0_0_60px_rgba(56,189,248,0.5)]",
    ringClass: "animate-orb-spin-fast",
  },
  speaking: {
    statusLabel: "Speaking response",
    coreGradient: "from-[#00D9FF] via-[#2563EB] to-[#0F172A]",
    ringColor: "border-[#67E8F9]",
    glowShadow: "shadow-[0_0_70px_rgba(0,217,255,0.6)]",
    ringClass: "animate-orb-spin",
  },
  error: {
    statusLabel: "Attention needed",
    coreGradient: "from-[#EF4444] via-[#B91C1C] to-[#050B18]",
    ringColor: "border-[#F87171]",
    glowShadow: "shadow-[0_0_50px_rgba(239,68,68,0.45)]",
    ringClass: "",
  },
};

export const AiOrb: React.FC<AiOrbProps> = ({
  state,
  audioLevel = 0,
  size = "lg",
  hideLabel = false,
  onClick,
  label,
}) => {
  const cfg = STATE_CONFIG[state];
  const dim =
    size === "lg"
      ? "w-36 h-36 sm:w-44 sm:h-44"
      : size === "sm"
      ? "w-7 h-7"
      : "w-24 h-24";
  const innerDim =
    size === "lg"
      ? "w-24 h-24 sm:w-28 sm:h-28"
      : size === "sm"
      ? "w-5 h-5"
      : "w-16 h-16";
  const scaleBoost =
    state === "listening" || state === "speaking"
      ? 1 + Math.min(0.16, audioLevel / 500)
      : 1;

  return (
    <div className="flex flex-col items-center gap-3 select-none">
      <button
        type="button"
        onClick={onClick}
        aria-label={label || cfg.statusLabel}
        className={`relative ${dim} flex items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#00D9FF] cursor-pointer group transition-transform duration-200 active:scale-95`}
      >
        {/* Expanding ripple when active */}
        {(state === "listening" || state === "speaking") && (
          <>
            <span
              aria-hidden="true"
              className="absolute inset-1 rounded-full border border-[#00D9FF]/50 animate-orb-ripple pointer-events-none"
            />
            <span
              aria-hidden="true"
              style={{ animationDelay: "0.7s" }}
              className="absolute inset-1 rounded-full border border-[#1677FF]/40 animate-orb-ripple pointer-events-none"
            />
          </>
        )}

        {/* Outer holographic orbital ring */}
        <span
          aria-hidden="true"
          className={`absolute inset-0 rounded-full border border-dashed ${cfg.ringColor} ${cfg.ringClass} opacity-80 pointer-events-none`}
        />

        {/* Counter-rotating telemetry arc */}
        <span
          aria-hidden="true"
          className="absolute inset-2.5 rounded-full border-t-2 border-r border-transparent border-t-[#00D9FF]/80 border-r-[#1677FF]/40 animate-orb-spin-reverse pointer-events-none"
        />

        {/* Core glowing orb */}
        <span
          style={{ transform: `scale(${scaleBoost})` }}
          className={`relative ${innerDim} rounded-full bg-gradient-to-br ${cfg.coreGradient} ${cfg.glowShadow} border border-white/25 flex items-center justify-center transition-transform duration-150 ${
            state === "idle" ? "animate-orb-breathe" : ""
          }`}
        >
          {/* Specular glass reflection */}
          <span
            aria-hidden="true"
            className="absolute inset-2 rounded-full bg-gradient-to-b from-white/30 via-transparent to-transparent pointer-events-none"
          />

          {/* Inner harmonic bars / geometric eye */}
          {state === "listening" || state === "speaking" ? (
            <span className="flex items-center gap-1 h-7" aria-hidden="true">
              {[0.55, 0.95, 0.7, 1, 0.6].map((mult, idx) => {
                const h = Math.max(8, Math.round((14 + audioLevel * 0.18) * mult));
                return (
                  <span
                    key={idx}
                    style={{ height: `${h}px` }}
                    className="w-1 rounded-full bg-white transition-all duration-100"
                  />
                );
              })}
            </span>
          ) : state === "processing" ? (
            <span className="w-7 h-7 rounded-full border-2 border-white/30 border-t-white animate-spin" />
          ) : (
            <span
              className={`${
                size === "sm" ? "w-2 h-2" : "w-4 h-4"
              } rounded-full bg-[#00D9FF]/90 shadow-[0_0_16px_#00D9FF]`}
            />
          )}
        </span>
      </button>

      {!hideLabel && (
        <span className="text-xs font-medium tracking-wide text-slate-600 dark:text-[#9BAAC4]">
          {label || cfg.statusLabel}
        </span>
      )}
    </div>
  );
};
