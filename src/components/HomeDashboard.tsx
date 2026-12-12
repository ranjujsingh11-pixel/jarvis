import React, { useEffect, useMemo, useState } from "react";
import {
  Activity,
  CheckCircle2,
  Globe,
  Mic,
  Moon,
  Plus,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import type {
  AppSettings,
  BackgroundJob,
  FitnessGoal,
  FitnessLog,
  LifeScoreBreakdown,
  OrbState,
  PersonalityConfig,
  PrimaryTab,
  ReminderItem,
  StudySession,
  SubScreen,
  TaskItem,
  Transaction,
  UsageMetrics,
  WhatsAppMessageItem,
} from "../types/mylife";
import { getTodayIso } from "../utils/lifeScore";
import { AiOrb } from "./AiOrb";

interface HomeDashboardProps {
  orbState: OrbState;
  audioLevel: number;
  aiConfigured: boolean;
  personality: PersonalityConfig;
  settings: AppSettings;
  tasks: TaskItem[];
  reminders: ReminderItem[];
  fitnessLogs: FitnessLog[];
  fitnessGoal: FitnessGoal;
  transactions: Transaction[];
  studySessions: StudySession[];
  backgroundJobs: BackgroundJob[];
  whatsappInbox: WhatsAppMessageItem[];
  usageMetrics: UsageMetrics;
  lifeScore: LifeScoreBreakdown;
  dailyInsights: { generatedAt: string; items: string[] } | null;
  insightsLoading: boolean;
  onRefreshInsights: () => void;
  onOrbTap: () => void;
  onNavigateTab: (tab: PrimaryTab) => void;
  onOpenSubScreen: (screen: SubScreen) => void;
  onToggleTask: (taskId: string) => void;
}

function buildSmoothPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cx = ((p0.x + p1.x) / 2).toFixed(1);
    d += ` C ${cx} ${p0.y.toFixed(1)}, ${cx} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  return d;
}

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  orbState,
  audioLevel,
  aiConfigured,
  personality,
  settings,
  tasks,
  reminders,
  fitnessLogs,
  fitnessGoal,
  transactions,
  studySessions,
  backgroundJobs,
  whatsappInbox,
  usageMetrics,
  lifeScore,
  dailyInsights,
  insightsLoading,
  onRefreshInsights,
  onOrbTap,
  onNavigateTab,
  onOpenSubScreen,
  onToggleTask,
}) => {
  const [now, setNow] = useState(() => new Date());
  const [chartMode, setChartMode] = useState<"activity" | "cashflow">("activity");

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(id);
  }, []);

  const today = getTodayIso();
  const todayTasks = tasks.filter((t) => t.dueDate === today);
  const completedTasksCount = tasks.filter((t) => t.completed).length;
  const displayTasks =
    todayTasks.length > 0 ? todayTasks : tasks.filter((t) => !t.completed);

  const todaySteps = fitnessLogs
    .filter((l) => l.date === today)
    .reduce((sum, l) => sum + l.steps, 0);
  const todayActiveMin = fitnessLogs
    .filter((l) => l.date === today)
    .reduce((sum, l) => sum + l.durationMinutes, 0);
  const stepsRatio = Math.min(
    1,
    Math.max(0.08, todaySteps / Math.max(1, fitnessGoal.dailySteps))
  );

  const totalStudyMin = studySessions.reduce((sum, s) => sum + s.durationMinutes, 0);
  const queuedJobsCount = backgroundJobs.filter((j) => j.status === "queued").length;
  const completedJobsCount = backgroundJobs.filter((j) => j.status === "completed").length;
  const pendingWaCount = whatsappInbox.filter((w) => w.status === "pending").length;

  const hasAnyActivity =
    tasks.length > 0 ||
    reminders.length > 0 ||
    fitnessLogs.length > 0 ||
    transactions.length > 0 ||
    studySessions.length > 0 ||
    backgroundJobs.length > 0;

  // Build 7-day trend points for the Top-Right Smooth Area Chart
  const chartSeries = useMemo(() => {
    const days: { label: string; iso: string; value: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString(undefined, { weekday: "short" });

      if (chartMode === "activity") {
        const daySteps = fitnessLogs
          .filter((l) => l.date === iso)
          .reduce((s, l) => s + l.steps, 0);
        const dayTasks = tasks.filter((t) => t.dueDate === iso && t.completed).length;
        const dayStudy = studySessions
          .filter((s) => s.date === iso)
          .reduce((s, x) => s + x.durationMinutes, 0);
        const scoreVal = Math.min(
          100,
          Math.round((daySteps / Math.max(1, fitnessGoal.dailySteps)) * 50 + dayTasks * 15 + dayStudy * 0.4)
        );
        days.push({ label, iso, value: scoreVal });
      } else {
        const net = transactions
          .filter((t) => t.date === iso)
          .reduce((s, t) => s + (t.type === "income" ? t.amount : -t.amount), 0);
        days.push({ label, iso, value: net });
      }
    }
    return days;
  }, [chartMode, fitnessGoal.dailySteps, fitnessLogs, studySessions, tasks, transactions]);

  const areaGeometry = useMemo(() => {
    const w = 480;
    const h = 156;
    const padX = 18;
    const padY = 18;
    const vals = chartSeries.map((d) => d.value);
    const minVal = Math.min(0, ...vals);
    const maxVal = Math.max(100, ...vals);
    const span = Math.max(1, maxVal - minVal);

    const pts = chartSeries.map((d, idx) => {
      const x = padX + (idx / Math.max(1, chartSeries.length - 1)) * (w - padX * 2);
      const y = h - padY - ((d.value - minVal) / span) * (h - padY * 2);
      return { x, y, ...d };
    });

    const linePath = buildSmoothPath(pts);
    const areaPath =
      pts.length > 1
        ? `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${h - padY} L ${pts[0].x.toFixed(1)} ${h - padY} Z`
        : "";
    return { w, h, padY, pts, linePath, areaPath, minVal, maxVal };
  }, [chartSeries]);

  // Multi-segment Donut Ring data (Bottom-Left)
  const donutData = useMemo(() => {
    const focusHours = +(totalStudyMin / 60).toFixed(1);
    const activeHours = +(
      fitnessLogs.reduce((s, l) => s + l.durationMinutes, 0) / 60
    ).toFixed(1);
    const taskHours = +(tasks.filter((t) => t.completed).length * 0.75 + Math.max(0, tasks.length - completedTasksCount) * 0.5).toFixed(1);
    const aiHours = +(usageMetrics.minutesSavedEstimate / 60).toFixed(1);

    const rawSegments = [
      { label: "Tasks", hours: taskHours, color: "var(--accent-primary)" },
      { label: "Study", hours: focusHours, color: "var(--accent-secondary)" },
      { label: "Activity", hours: activeHours, color: "var(--accent-tertiary)" },
      { label: "AI Saved", hours: aiHours, color: "#64748B" },
    ];
    const total = rawSegments.reduce((s, x) => s + x.hours, 0);
    const displaySegments =
      total > 0
        ? rawSegments
        : [
            { label: "Tasks", hours: 0, color: "var(--accent-primary)" },
            { label: "Study", hours: 0, color: "var(--accent-secondary)" },
            { label: "Activity", hours: 0, color: "var(--accent-tertiary)" },
            { label: "AI Saved", hours: 0, color: "#64748B" },
          ];
    return { segments: displaySegments, total: +total.toFixed(1) };
  }, [completedTasksCount, fitnessLogs, tasks, totalStudyMin, usageMetrics.minutesSavedEstimate]);

  // 6-Axis Hexagonal Radar data (Bottom-Middle)
  const radarAxes = useMemo(() => {
    const dims = lifeScore.dimensions;
    const findScore = (k: string) => dims.find((d) => d.key === k)?.score || 0;
    const autopilotScore = Math.min(100, completedJobsCount * 25 + (settings.overnightAutoRun ? 20 : 0));
    const axes = [
      { label: "Tasks", val: findScore("productivity") },
      { label: "Study", val: findScore("learning") },
      { label: "Fitness", val: findScore("activity") },
      { label: "Goals", val: findScore("goals") },
      { label: "Finance", val: findScore("finance") },
      { label: "Autopilot", val: autopilotScore },
    ];
    const cx = 110;
    const cy = 96;
    const r = 56;
    const points = axes.map((a, idx) => {
      const angle = (-Math.PI / 2) + (idx * Math.PI * 2) / axes.length;
      const dist = (Math.max(12, a.val) / 100) * r;
      return {
        ...a,
        px: cx + Math.cos(angle) * dist,
        py: cy + Math.sin(angle) * dist,
        lx: cx + Math.cos(angle) * (r + 24),
        ly: cy + Math.sin(angle) * (r + 20),
      };
    });
    return { cx, cy, r, axes, points };
  }, [completedJobsCount, lifeScore.dimensions, settings.overnightAutoRun]);

  // Life Score Arc Gauge (Top-Left card)
  const scoreArcDash = 118;
  const scoreRatio = lifeScore.hasData ? lifeScore.overall / 100 : 0;

  return (
    <div className="space-y-5">
      {/* ROW 1: White High-Contrast Snapshot Card (left) + Smooth Gradient Area Chart (right) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* 1. Signature Frosted iOS Hero Snapshot Card */}
        <div className="lg:col-span-5 studio-contrast-card p-6 flex flex-col justify-between gap-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                Life Snapshot
              </h2>
              <p className="text-xs text-slate-500 dark:text-white/65">
                {now.toLocaleDateString(undefined, {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                })}{" "}
                · {settings.planTier === "pro" ? "Pro Tier" : "Standard"}
              </p>
            </div>
            <div className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-full bg-slate-900/5 dark:bg-white/15 backdrop-blur-md border border-white/40 dark:border-white/20 hover:bg-white/30 transition-colors">
              <AiOrb
                state={orbState}
                audioLevel={audioLevel}
                onClick={onOrbTap}
                size="sm"
                hideLabel
              />
              <button
                type="button"
                onClick={onOrbTap}
                className="text-[11px] font-semibold text-slate-900 dark:text-white pr-1 cursor-pointer"
              >
                {orbState === "listening" ? "Listening" : "Speak"}
              </button>
            </div>
          </div>

          {/* Clean 4-row Info Grid */}
          <dl className="grid grid-cols-2 gap-y-2.5 text-xs">
            <dt className="text-slate-500 dark:text-white/60 font-medium">Profile</dt>
            <dd className="text-slate-900 dark:text-white font-semibold truncate">{settings.userName}</dd>

            <dt className="text-slate-500 dark:text-white/60 font-medium">Assistant</dt>
            <dd className="text-slate-900 dark:text-white font-semibold truncate">
              {personality.assistantName} ({personality.preset})
            </dd>

            <dt className="text-slate-500 dark:text-white/60 font-medium">Sleep Autopilot</dt>
            <dd className="text-slate-900 dark:text-white font-semibold font-mono-tabular">
              {settings.overnightAutoRun
                ? `${settings.sleepWindowStart}–${settings.sleepWindowEnd}`
                : "Manual"}
            </dd>

            <dt className="text-slate-500 dark:text-white/60 font-medium">Active Queues</dt>
            <dd className="text-slate-900 dark:text-white font-semibold font-mono-tabular">
              {queuedJobsCount} night · {pendingWaCount} chats
            </dd>
          </dl>

          {/* Bottom Split Gauges: Vertical Mint Bar + Rose Arc Gauge */}
          <div className="pt-3 border-t border-slate-900/10 dark:border-white/15 flex items-center justify-between gap-4">
            {/* Vertical Steps Progress Meter */}
            <button
              type="button"
              onClick={() => onOpenSubScreen("fitness")}
              className="flex items-center gap-3 text-left group cursor-pointer"
            >
              <div className="w-2 h-11 rounded-full bg-slate-900/10 dark:bg-white/15 overflow-hidden flex flex-col justify-end">
                <div
                  style={{
                    height: `${Math.round(stepsRatio * 100)}%`,
                    backgroundColor: "var(--accent-primary)",
                  }}
                  className="w-full rounded-full transition-all"
                />
              </div>
              <div>
                <p className="font-mono-tabular text-lg font-bold text-slate-900 dark:text-white group-hover:underline">
                  {todaySteps.toLocaleString()}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-white/65">
                  Steps · {todayActiveMin}m active
                </p>
              </div>
            </button>

            {/* Open Rose/Secondary Arc Gauge for Life Score */}
            <button
              type="button"
              onClick={() => onNavigateTab("insights")}
              className="flex items-center gap-3 text-left group cursor-pointer"
            >
              <div className="relative w-14 h-12 flex items-center justify-center">
                <svg viewBox="0 0 64 52" className="w-14 h-12 overflow-visible">
                  <path
                    d="M 10 44 A 24 24 0 1 1 54 44"
                    fill="none"
                    stroke="currentColor"
                    className="text-slate-300 dark:text-white/20"
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 10 44 A 24 24 0 1 1 54 44"
                    fill="none"
                    stroke="var(--accent-secondary)"
                    strokeWidth="5"
                    strokeLinecap="round"
                    strokeDasharray={scoreArcDash}
                    strokeDashoffset={scoreArcDash * (1 - scoreRatio)}
                  />
                </svg>
              </div>
              <div>
                <p className="font-mono-tabular text-lg font-bold text-slate-900 dark:text-white group-hover:underline">
                  {lifeScore.hasData ? `${lifeScore.overall}%` : "0%"}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-white/65">Life Score</p>
              </div>
            </button>
          </div>
        </div>

        {/* 2. Top-Right Smooth Gradient Area Chart */}
        <div className="lg:col-span-7 glass-card p-6 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                {chartMode === "activity"
                  ? "Weekly Momentum & Activity"
                  : "7-Day Net Cashflow"}
              </h2>
              <p className="text-xs text-slate-500 dark:text-[#9BAAC4]">
                {hasAnyActivity
                  ? "Computed live from your logged tasks, fitness, study & transactions"
                  : "Log activity or transactions to populate your curve"}
              </p>
            </div>

            <div className="inline-flex p-1 rounded-2xl glass-subcard">
              <button
                type="button"
                onClick={() => setChartMode("activity")}
                className={`px-3 py-1 rounded-xl text-xs font-medium cursor-pointer transition-all ${
                  chartMode === "activity"
                    ? "bg-white/90 dark:bg-white/20 text-slate-900 dark:text-white shadow-sm backdrop-blur-md"
                    : "text-slate-500 dark:text-[#9BAAC4]"
                }`}
              >
                Momentum
              </button>
              <button
                type="button"
                onClick={() => setChartMode("cashflow")}
                className={`px-3 py-1 rounded-xl text-xs font-medium cursor-pointer transition-all ${
                  chartMode === "cashflow"
                    ? "bg-white/90 dark:bg-white/20 text-slate-900 dark:text-white shadow-sm backdrop-blur-md"
                    : "text-slate-500 dark:text-[#9BAAC4]"
                }`}
              >
                Cashflow
              </button>
            </div>
          </div>

          <div className="relative w-full">
            <svg
              viewBox={`0 0 ${areaGeometry.w} ${areaGeometry.h}`}
              className="w-full h-44 overflow-visible"
              role="img"
              aria-label="Weekly trend area chart"
            >
              <defs>
                <linearGradient id="studioAreaFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--accent-tertiary)" stopOpacity="0.52" />
                  <stop offset="100%" stopColor="var(--accent-tertiary)" stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {[0.2, 0.45, 0.7, 0.95].map((pct, i) => {
                const y = areaGeometry.padY + pct * (areaGeometry.h - areaGeometry.padY * 2);
                return (
                  <line
                    key={i}
                    x1={16}
                    x2={areaGeometry.w - 16}
                    y1={y}
                    y2={y}
                    stroke="currentColor"
                    className="text-slate-200 dark:text-white/10"
                    strokeWidth="1"
                  />
                );
              })}

              {areaGeometry.areaPath && (
                <path d={areaGeometry.areaPath} fill="url(#studioAreaFill)" />
              )}
              {areaGeometry.linePath && (
                <path
                  d={areaGeometry.linePath}
                  fill="none"
                  stroke="var(--accent-tertiary)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              )}

              {areaGeometry.pts.map((pt) => (
                <g key={pt.iso}>
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="3.2"
                    fill="var(--accent-primary)"
                    className="opacity-85"
                  />
                  <text
                    x={pt.x}
                    y={areaGeometry.h - 2}
                    textAnchor="middle"
                    className="fill-slate-400 dark:fill-[#9BAAC4] text-[10px]"
                  >
                    {pt.label}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        </div>
      </section>

      {/* ROW 2: 3 Signature Analytics & Schedule Bento Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-5">
        {/* 3. Multi-Segment Donut Ring (Daily Schedule / Focus) */}
        <div className="lg:col-span-4 glass-card p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Daily Focus Ring
            </h2>
            <button
              type="button"
              onClick={() => onOpenSubScreen("study")}
              className="text-xs font-medium text-slate-500 dark:text-[#9BAAC4] hover:underline cursor-pointer"
            >
              Track
            </button>
          </div>

          <div className="flex items-center justify-between gap-4 py-1">
            <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
              <svg viewBox="0 0 120 120" className="w-32 h-32 -rotate-90">
                <circle
                  cx="60"
                  cy="60"
                  r="46"
                  fill="none"
                  stroke="currentColor"
                  className="text-slate-200 dark:text-white/10"
                  strokeWidth="10"
                />
                {(() => {
                  const circ = 2 * Math.PI * 46;
                  const total = donutData.total || 1;
                  let offset = 0;
                  return donutData.segments.map((seg) => {
                    const segLen =
                      donutData.total > 0 ? (seg.hours / total) * circ : circ / 4;
                    const dash = `${Math.max(0, segLen - 4)} ${circ}`;
                    const el = (
                      <circle
                        key={seg.label}
                        cx="60"
                        cy="60"
                        r="46"
                        fill="none"
                        stroke={seg.color}
                        strokeWidth="10"
                        strokeLinecap="round"
                        strokeDasharray={dash}
                        strokeDashoffset={-offset}
                        className={donutData.total === 0 ? "opacity-25" : ""}
                      />
                    );
                    offset += segLen;
                    return el;
                  });
                })()}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-[11px] text-slate-500 dark:text-[#9BAAC4]">Total</span>
                <span className="font-mono-tabular text-sm font-bold text-slate-900 dark:text-white">
                  {donutData.total} hrs
                </span>
              </div>
            </div>

            <div className="flex-1 space-y-2.5">
              {donutData.segments.map((seg) => (
                <div key={seg.label} className="flex items-center justify-between text-xs gap-2">
                  <span className="inline-flex items-center gap-2 text-slate-700 dark:text-slate-200 truncate">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: seg.color }}
                    />
                    {seg.label}
                  </span>
                  <span className="font-mono-tabular text-slate-500 dark:text-[#9BAAC4]">
                    {seg.hours}h
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 4. 6-Axis Hexagonal Radar (Life Balance) */}
        <div className="lg:col-span-4 glass-card p-6 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Globe className="w-4 h-4 text-slate-400" />
              Life Balance
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab("insights")}
              className="text-xs font-medium text-slate-500 dark:text-[#9BAAC4] hover:underline cursor-pointer"
            >
              Details
            </button>
          </div>

          <svg viewBox="0 0 220 192" className="w-full h-44 mx-auto">
            {[0.35, 0.68, 1].map((scale, idx) => {
              const pts = radarAxes.axes
                .map((_, i) => {
                  const angle = -Math.PI / 2 + (i * Math.PI * 2) / radarAxes.axes.length;
                  const x = radarAxes.cx + Math.cos(angle) * radarAxes.r * scale;
                  const y = radarAxes.cy + Math.sin(angle) * radarAxes.r * scale;
                  return `${x.toFixed(1)},${y.toFixed(1)}`;
                })
                .join(" ");
              return (
                <polygon
                  key={idx}
                  points={pts}
                  fill="none"
                  stroke="currentColor"
                  className="text-slate-200 dark:text-white/12"
                  strokeWidth="1"
                />
              );
            })}

            <polygon
              points={radarAxes.points
                .map((p) => `${p.px.toFixed(1)},${p.py.toFixed(1)}`)
                .join(" ")}
              fill="var(--accent-secondary)"
              fillOpacity="0.24"
              stroke="var(--accent-secondary)"
              strokeWidth="1.8"
            />

            {radarAxes.points.map((p) => (
              <g key={p.label}>
                <text
                  x={p.lx}
                  y={p.ly}
                  textAnchor="middle"
                  className="fill-slate-600 dark:fill-[#9BAAC4] text-[9px] font-medium"
                >
                  {p.label}
                </text>
                <text
                  x={p.lx}
                  y={p.ly + 11}
                  textAnchor="middle"
                  className="fill-slate-900 dark:fill-white text-[9px] font-mono-tabular font-semibold"
                >
                  {p.val}%
                </text>
              </g>
            ))}
          </svg>
        </div>

        {/* 5. Horizontal Pill Timeline (Schedule & Overnight Autopilot) */}
        <div className="md:col-span-2 lg:col-span-4 glass-card p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Autopilot &amp; Channels
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab("autopilot")}
              className="text-xs font-medium text-slate-500 dark:text-[#9BAAC4] hover:underline cursor-pointer"
            >
              Queue
            </button>
          </div>

          <div className="space-y-3.5">
            {[
              {
                label: "Planner",
                pill: `${completedTasksCount}/${tasks.length || 0} done`,
                leftPct: 58,
                bg: "var(--accent-tertiary)",
                text: "#0F172A",
                tab: "planner" as PrimaryTab,
              },
              {
                label: "Messages",
                pill: `${pendingWaCount} pending`,
                leftPct: 32,
                bg: "var(--accent-primary)",
                text: "#0F172A",
                tab: "messages" as PrimaryTab,
              },
              {
                label: "Sleep AI",
                pill: settings.overnightAutoRun ? `${queuedJobsCount} queued` : "Paused",
                leftPct: 45,
                bg: "#64748B",
                text: "#FFFFFF",
                tab: "autopilot" as PrimaryTab,
              },
              {
                label: "Briefing",
                pill: `${completedJobsCount} ready`,
                leftPct: 10,
                bg: "var(--accent-secondary)",
                text: "#FFFFFF",
                tab: "autopilot" as PrimaryTab,
              },
            ].map((row) => (
              <button
                key={row.label}
                type="button"
                onClick={() => onNavigateTab(row.tab)}
                className="w-full flex items-center gap-3 text-left group cursor-pointer"
              >
                <span className="w-16 text-[11px] text-slate-500 dark:text-[#9BAAC4] shrink-0">
                  {row.label}
                </span>
                <div className="flex-1 relative h-6 flex items-center">
                  <div className="w-full h-px bg-slate-200 dark:bg-white/10" />
                  <span
                    style={{
                      left: `${row.leftPct}%`,
                      backgroundColor: row.bg,
                      color: row.text,
                    }}
                    className="absolute px-2.5 py-0.5 rounded-md text-[10px] font-semibold whitespace-nowrap shadow-sm group-hover:scale-[1.03] transition-transform"
                  >
                    {row.pill}
                  </span>
                </div>
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between text-[10px] font-mono-tabular text-slate-400 dark:text-[#9BAAC4]/70 pl-16">
            <span>06:00</span>
            <span>12:00</span>
            <span>18:00</span>
            <span>23:00</span>
            <span>07:00</span>
          </div>
        </div>
      </section>

      {/* ROW 3: Compact Actionable Tasks & AI Daily Insights */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 glass-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#4DE6C8]" />
              Priority Tasks &amp; Quick Shortcuts
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigateTab("planner")}
                className="text-xs font-medium text-slate-500 dark:text-[#9BAAC4] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Task
              </button>
            </div>
          </div>

          {displayTasks.length === 0 ? (
            <div className="py-5 text-center border border-dashed border-slate-200 dark:border-white/10 rounded-2xl">
              <p className="text-xs text-slate-500 dark:text-[#9BAAC4]">
                No pending tasks. Create one in Planner or offload research to Overnight Autopilot.
              </p>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => onNavigateTab("planner")}
                  className="px-3.5 py-1.5 rounded-xl bg-white text-slate-900 text-xs font-semibold cursor-pointer"
                >
                  Open Planner
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTab("autopilot")}
                  className="px-3.5 py-1.5 rounded-xl glass-subcard text-xs font-medium cursor-pointer"
                >
                  Queue Background AI
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {displayTasks.slice(0, 4).map((task) => (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => onToggleTask(task.id)}
                  className="w-full p-3 rounded-2xl glass-subcard flex items-center justify-between gap-3 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                        task.completed
                          ? "bg-[#4DE6C8] border-[#4DE6C8] text-slate-900"
                          : "border-slate-400 dark:border-white/25"
                      }`}
                    >
                      {task.completed && <CheckCircle2 className="w-3 h-3" />}
                    </span>
                    <span
                      className={`text-xs font-medium truncate ${
                        task.completed
                          ? "line-through opacity-50"
                          : "text-slate-900 dark:text-white"
                      }`}
                    >
                      {task.title}
                    </span>
                  </div>
                  <span className="text-[11px] font-mono-tabular text-slate-400 shrink-0">
                    {task.dueTime || task.dueDate}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 glass-card p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#F43F7B]" />
              AI Daily Insights
            </h2>
            <button
              type="button"
              onClick={onRefreshInsights}
              disabled={insightsLoading || !hasAnyActivity || !aiConfigured}
              className="px-2.5 py-1 rounded-xl glass-subcard text-xs font-medium inline-flex items-center gap-1 disabled:opacity-45 cursor-pointer"
            >
              <RefreshCw className={`w-3 h-3 ${insightsLoading ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>

          {dailyInsights && dailyInsights.items.length > 0 ? (
            <ul className="space-y-2">
              {dailyInsights.items.slice(0, 3).map((line, i) => (
                <li
                  key={i}
                  className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed p-2.5 rounded-xl glass-subcard"
                >
                  {line}
                </li>
              ))}
            </ul>
          ) : (
            <div className="py-4 text-xs text-slate-500 dark:text-[#9BAAC4] space-y-2">
              <p>
                {hasAnyActivity
                  ? `You have completed ${completedTasksCount} tasks and saved ~${usageMetrics.minutesSavedEstimate}m with MyLife AI.`
                  : "Record tasks, fitness steps, expenses, or background jobs to unlock AI insights."}
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigateTab("messages")}
                  className="px-3 py-1.5 rounded-xl glass-subcard text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Activity className="w-3.5 h-3.5 text-[#4DE6C8]" />
                  Gmail &amp; WhatsApp
                </button>
                <button
                  type="button"
                  onClick={() => onOpenSubScreen("settings")}
                  className="px-3 py-1.5 rounded-xl glass-subcard text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Moon className="w-3.5 h-3.5 text-[#B5A8F7]" />
                  Customize Theme &amp; Icon
                </button>
                <button
                  type="button"
                  onClick={onOrbTap}
                  className="px-3 py-1.5 rounded-xl glass-subcard text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Mic className="w-3.5 h-3.5 text-[#F43F7B]" />
                  Talk to AI
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
