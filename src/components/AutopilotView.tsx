import React, { useState } from "react";
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Crown,
  Moon,
  Play,
  Plus,
  Sparkles,
  Trash2,
  Zap,
} from "lucide-react";
import type {
  AppSettings,
  BackgroundJob,
  PlanTier,
  TaskItem,
  UsageMetrics,
} from "../types/mylife";

interface AutopilotViewProps {
  settings: AppSettings;
  usageMetrics: UsageMetrics;
  backgroundJobs: BackgroundJob[];
  pendingPlannerTasks: TaskItem[];
  runningQueue: boolean;
  aiConfigured: boolean;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  onAddBackgroundJob: (job: {
    title: string;
    prompt: string;
    category: BackgroundJob["category"];
    runMode: BackgroundJob["runMode"];
  }) => void;
  onDeleteBackgroundJob: (id: string) => void;
  onMarkReviewed: (id: string) => void;
  onRunQueueNow: (onlyJobId?: string) => Promise<void>;
  onSaveResultToMemory: (title: string, content: string) => void;
  onNotify: (msg: string) => void;
}

export function isWithinSleepWindow(startHHMM: string, endHHMM: string, now = new Date()): boolean {
  const parseMin = (hhmm: string) => {
    const [h, m] = hhmm.split(":").map((n) => Number(n) || 0);
    return h * 60 + m;
  };
  const start = parseMin(startHHMM || "23:00");
  const end = parseMin(endHHMM || "07:00");
  const current = now.getHours() * 60 + now.getMinutes();
  if (start === end) return true;
  if (start < end) {
    return current >= start && current <= end;
  }
  // Crosses midnight (e.g., 23:00 -> 07:00)
  return current >= start || current <= end;
}

export const AutopilotView: React.FC<AutopilotViewProps> = ({
  settings,
  usageMetrics,
  backgroundJobs,
  pendingPlannerTasks,
  runningQueue,
  aiConfigured,
  onUpdateSettings,
  onAddBackgroundJob,
  onDeleteBackgroundJob,
  onMarkReviewed,
  onRunQueueNow,
  onSaveResultToMemory,
  onNotify,
}) => {
  const [title, setTitle] = useState("");
  const [prompt, setPrompt] = useState("");
  const [category, setCategory] = useState<BackgroundJob["category"]>("research");
  const [runMode, setRunMode] = useState<BackgroundJob["runMode"]>("overnight");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const sleepActiveNow = isWithinSleepWindow(
    settings.sleepWindowStart,
    settings.sleepWindowEnd
  );

  const queuedJobs = backgroundJobs.filter((j) => j.status === "queued" || j.status === "running");
  const completedJobs = backgroundJobs.filter((j) => j.status === "completed");
  const failedJobs = backgroundJobs.filter((j) => j.status === "failed");

  const dailyAiCap = settings.planTier === "pro" ? 200 : 25;
  const overnightCap = settings.planTier === "pro" ? 999 : 3;
  const aiProgressPct = Math.min(100, Math.round((usageMetrics.aiCallsToday / dailyAiCap) * 100));

  const handleSubmitJob = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !prompt.trim()) return;
    if (
      settings.planTier === "standard" &&
      queuedJobs.length >= overnightCap
    ) {
      onNotify("Standard plan allows up to 3 queued background tasks. Switch to MyLife Pro for unlimited queues.");
      return;
    }
    onAddBackgroundJob({
      title: title.trim(),
      prompt: prompt.trim(),
      category,
      runMode,
    });
    setTitle("");
    setPrompt("");
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((c) => (c === id ? null : c)), 1800);
    } catch {
      onNotify("Copy unavailable.");
    }
  };

  const handlePlanSwitch = (tier: PlanTier) => {
    onUpdateSettings({ planTier: tier });
    onNotify(
      tier === "pro"
        ? "MyLife Pro benefits activated: expanded daily capacity & unlimited overnight background tasks."
        : "Switched to Standard tier."
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Overnight Autopilot &amp; Usage Benefits
          </h1>
          <p className="text-xs text-slate-500 dark:text-[#9BAAC4]">
            Queue research, briefings, and drafts so Gemini finishes them in the background while you sleep.
          </p>
        </div>

        <button
          type="button"
          disabled={runningQueue || queuedJobs.length === 0 || !aiConfigured}
          onClick={() => void onRunQueueNow()}
          style={{ backgroundColor: "var(--accent-primary)", color: "#0F172A" }}
          className="min-h-[42px] px-5 rounded-2xl text-xs font-semibold inline-flex items-center gap-2 disabled:opacity-45 whitespace-nowrap cursor-pointer"
        >
          <Play className="w-3.5 h-3.5" />
          {runningQueue
            ? "Completing Background Tasks..."
            : `Run Queued Tasks Now (${queuedJobs.length})`}
        </button>
      </div>

      {/* Plan Tier & Usage Benefits Strip */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 glass-card p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div
                style={{ backgroundColor: "var(--accent-secondary)" }}
                className="w-9 h-9 rounded-xl text-white flex items-center justify-center"
              >
                <Crown className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  {settings.planTier === "pro" ? "MyLife Pro Benefits Active" : "Standard Plan"}
                </h2>
                <p className="text-xs text-slate-500 dark:text-[#9BAAC4]">
                  Higher usage multiplies background automation, Gmail/WhatsApp triage, and time saved.
                </p>
              </div>
            </div>

            <div className="inline-flex p-1 rounded-xl glass-subcard">
              <button
                type="button"
                onClick={() => handlePlanSwitch("standard")}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                  settings.planTier === "standard"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-500 dark:text-[#9BAAC4]"
                }`}
              >
                Standard
              </button>
              <button
                type="button"
                onClick={() => handlePlanSwitch("pro")}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                  settings.planTier === "pro"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-500 dark:text-[#9BAAC4]"
                }`}
              >
                MyLife Pro
              </button>
            </div>
          </div>

          {/* Usage Progress & Real Benefit Metrics */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-600 dark:text-[#9BAAC4]">
                Daily AI Capacity ({usageMetrics.aiCallsToday} / {dailyAiCap} calls today)
              </span>
              <span className="font-mono-tabular font-semibold text-slate-900 dark:text-white">
                {aiProgressPct}%
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                style={{
                  width: `${Math.max(4, aiProgressPct)}%`,
                  background: "linear-gradient(90deg, var(--accent-primary), var(--accent-secondary))",
                }}
                className="h-full rounded-full transition-all"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-1">
            <div className="p-3.5 rounded-2xl glass-subcard">
              <p className="text-[11px] text-slate-500 dark:text-[#9BAAC4]">Tasks Automated</p>
              <p className="mt-1 font-mono-tabular text-lg font-bold text-slate-900 dark:text-white">
                {usageMetrics.backgroundTasksDone}
              </p>
            </div>
            <div className="p-3.5 rounded-2xl glass-subcard">
              <p className="text-[11px] text-slate-500 dark:text-[#9BAAC4]">Messages Triaged</p>
              <p className="mt-1 font-mono-tabular text-lg font-bold text-slate-900 dark:text-white">
                {usageMetrics.messagesTriaged}
              </p>
            </div>
            <div className="p-3.5 rounded-2xl glass-subcard">
              <p className="text-[11px] text-slate-500 dark:text-[#9BAAC4]">Est. Time Saved</p>
              <p className="mt-1 font-mono-tabular text-lg font-bold text-slate-900 dark:text-white">
                {usageMetrics.minutesSavedEstimate}m
              </p>
            </div>
          </div>
        </div>

        {/* Sleep Window Scheduler */}
        <div className="lg:col-span-5 glass-card p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Moon className="w-4 h-4 text-[#B5A8F7]" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Sleep Window Runner
              </h2>
            </div>
            <span
              className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                sleepActiveNow
                  ? "bg-emerald-500/15 text-emerald-400"
                  : "bg-slate-500/15 text-slate-400"
              }`}
            >
              {sleepActiveNow ? "In Sleep Window" : "Armed for Night"}
            </span>
          </div>

          <label className="flex items-center justify-between gap-3 p-3.5 rounded-2xl glass-subcard cursor-pointer">
            <div>
              <p className="text-xs font-semibold text-slate-900 dark:text-white">
                Auto-run overnight queue
              </p>
              <p className="text-[11px] text-slate-500 dark:text-[#9BAAC4]">
                Automatically executes queued tasks when the sleep window opens while active.
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.overnightAutoRun}
              onChange={(e) => onUpdateSettings({ overnightAutoRun: e.target.checked })}
              className="w-5 h-5 accent-[#4DE6C8]"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-slate-500 dark:text-[#9BAAC4]">
                Sleep Starts
              </label>
              <input
                type="time"
                value={settings.sleepWindowStart}
                onChange={(e) => onUpdateSettings({ sleepWindowStart: e.target.value })}
                className="w-full min-h-[40px] px-3 rounded-xl glass-subcard text-xs font-mono-tabular text-slate-900 dark:text-white"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-slate-500 dark:text-[#9BAAC4]">
                Morning Briefing Ready
              </label>
              <input
                type="time"
                value={settings.sleepWindowEnd}
                onChange={(e) => onUpdateSettings({ sleepWindowEnd: e.target.value })}
                className="w-full min-h-[40px] px-3 rounded-xl glass-subcard text-xs font-mono-tabular text-slate-900 dark:text-white"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Queue Creation + Morning Briefing Deliverables */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-5">
          <form onSubmit={handleSubmitJob} className="glass-card p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Queue Task for Background AI
            </h2>

            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Draft weekly project status update"
              required
              className="w-full min-h-[42px] px-3.5 rounded-xl glass-subcard text-xs sm:text-sm text-slate-900 dark:text-white"
            />

            <div className="grid grid-cols-2 gap-3">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as BackgroundJob["category"])}
                className="min-h-[40px] px-3 rounded-xl glass-subcard text-xs text-slate-900 dark:text-white"
              >
                <option value="research">Research Brief</option>
                <option value="draft">Email / Doc Draft</option>
                <option value="plan">Action Plan</option>
                <option value="summary">Daily Summary</option>
              </select>

              <select
                value={runMode}
                onChange={(e) => setRunMode(e.target.value as BackgroundJob["runMode"])}
                className="min-h-[40px] px-3 rounded-xl glass-subcard text-xs text-slate-900 dark:text-white"
              >
                <option value="overnight">While Sleeping</option>
                <option value="immediate">Next Queue Pass</option>
              </select>
            </div>

            <textarea
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe the output you want waiting for you in the morning..."
              required
              className="w-full p-3.5 rounded-xl glass-subcard text-xs sm:text-sm text-slate-900 dark:text-white"
            />

            <button
              type="submit"
              style={{ backgroundColor: "var(--accent-secondary)" }}
              className="w-full min-h-[42px] rounded-xl text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add to Overnight Queue
            </button>
          </form>

          {pendingPlannerTasks.length > 0 && (
            <div className="glass-card p-5 space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-[#9BAAC4]">
                Offload Pending Planner Tasks
              </h3>
              <div className="space-y-2">
                {pendingPlannerTasks.slice(0, 4).map((task) => (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => {
                      onAddBackgroundJob({
                        title: `Prepare: ${task.title}`,
                        prompt: `Create a concrete step-by-step execution plan and starter draft for my planner task "${task.title}". Notes: ${task.notes || "None"}.`,
                        category: "plan",
                        runMode: "overnight",
                      });
                      onNotify(`Queued "${task.title}" for background AI.`);
                    }}
                    className="w-full text-left p-3 rounded-xl glass-subcard hover:border-white/25 flex items-center justify-between gap-2 text-xs text-slate-800 dark:text-slate-100 cursor-pointer"
                  >
                    <span className="truncate">{task.title}</span>
                    <Zap className="w-3.5 h-3.5 text-[#4DE6C8] shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Active Queue + Completed Morning Deliverables */}
        <div className="lg:col-span-7 space-y-5">
          {queuedJobs.length > 0 && (
            <div className="glass-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#4DE6C8]" />
                  Queued for Background Execution ({queuedJobs.length})
                </h2>
              </div>
              <div className="space-y-2.5">
                {queuedJobs.map((job) => (
                  <div
                    key={job.id}
                    className="p-3.5 rounded-2xl glass-subcard flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {job.title}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-[#9BAAC4] truncate">
                        {job.category} · {job.status === "running" ? "AI working now..." : job.runMode}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={runningQueue || !aiConfigured}
                        onClick={() => void onRunQueueNow(job.id)}
                        className="min-h-[32px] px-3 rounded-lg bg-white text-slate-900 text-[11px] font-semibold cursor-pointer disabled:opacity-45"
                      >
                        Run
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteBackgroundJob(job.id)}
                        className="min-h-[32px] min-w-[32px] rounded-lg text-slate-400 hover:text-rose-500 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="glass-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#F43F7B]" />
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Morning Briefing &amp; Deliverables ({completedJobs.length})
                </h2>
              </div>
            </div>

            {failedJobs.map((job) => (
              <div
                key={job.id}
                className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/25 flex items-center justify-between gap-3 text-xs text-rose-400"
              >
                <span className="truncate">
                  {job.title}: {job.error || "Failed to execute"}
                </span>
                <button
                  type="button"
                  onClick={() => onDeleteBackgroundJob(job.id)}
                  className="text-rose-300 hover:text-white cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            ))}

            {completedJobs.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-500 dark:text-[#9BAAC4]">
                No completed background deliverables yet. Queue a task and let AI prepare it for you overnight or on demand.
              </div>
            ) : (
              <div className="space-y-4">
                {completedJobs.map((job) => (
                  <div key={job.id} className="p-4 rounded-2xl glass-subcard space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-slate-900 dark:text-white">
                            {job.title}
                          </span>
                          {!job.reviewed && (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#4DE6C8]/20 text-[#4DE6C8]">
                              New
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-[#9BAAC4]">
                          Completed{" "}
                          {job.completedAt ? new Date(job.completedAt).toLocaleString() : ""}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => void handleCopy(job.id, job.output || "")}
                          className="min-h-[32px] px-2.5 rounded-lg glass-card text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
                        >
                          {copiedId === job.id ? (
                            <Check className="w-3 h-3 text-emerald-400" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          {copiedId === job.id ? "Copied" : "Copy"}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onSaveResultToMemory(job.title, (job.output || "").slice(0, 500));
                            onMarkReviewed(job.id);
                          }}
                          className="min-h-[32px] px-2.5 rounded-lg glass-card text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3 h-3 text-[#4DE6C8]" />
                          Save &amp; Review
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteBackgroundJob(job.id)}
                          className="min-h-[32px] min-w-[32px] rounded-lg text-slate-400 hover:text-rose-500 flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 whitespace-pre-wrap leading-relaxed max-h-60 overflow-y-auto">
                      {job.output}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
