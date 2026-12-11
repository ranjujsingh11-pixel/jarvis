import React from "react";
import type { LifeScoreBreakdown } from "../types/mylife";

interface LifeScoreRingProps {
  breakdown: LifeScoreBreakdown;
  size?: number;
  compact?: boolean;
}

export const LifeScoreRing: React.FC<LifeScoreRingProps> = ({
  breakdown,
  size = 136,
  compact = false,
}) => {
  const strokeWidth = compact ? 10 : 12;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = breakdown.hasData ? Math.max(0, Math.min(100, breakdown.overall)) : 0;
  const dashOffset = circumference - (progress / 100) * circumference;

  return (
    <div className="flex flex-col items-center">
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <defs>
            <linearGradient id="mylifeScoreGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#00D9FF" />
              <stop offset="100%" stopColor="#1677FF" />
            </linearGradient>
          </defs>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-slate-200 dark:text-[#152447]"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="url(#mylifeScoreGrad)"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="transition-all duration-700 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-mono-tabular text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            {breakdown.hasData ? breakdown.overall : "—"}
          </span>
          <span className="text-[11px] font-medium text-slate-500 dark:text-[#9BAAC4]">
            {breakdown.hasData ? "Habit Score" : "No data yet"}
          </span>
        </div>
      </div>
    </div>
  );
};
