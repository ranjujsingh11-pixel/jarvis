import React, { useEffect, useState } from "react";
import {
  Activity,
  Bell,
  BookOpen,
  Brain,
  CheckCircle2,
  Database,
  Mic,
  Plus,
  RefreshCw,
  Sparkles,
  Wallet,
} from "lucide-react";
import type {
  AppSettings,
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
} from "../types/mylife";
import { getTodayIso } from "../utils/lifeScore";
import { AiOrb } from "./AiOrb";
import { LifeScoreRing } from "./LifeScoreRing";
import { PWAInstallButton } from "./PWAInstallButton";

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
  lifeScore: LifeScoreBreakdown;
  dailyInsights: { generatedAt: string; items: string[] } | null;
  insightsLoading: boolean;
  onRefreshInsights: () => void;
  onOrbTap: () => void;
  onNavigateTab: (tab: PrimaryTab) => void;
  onOpenSubScreen: (screen: SubScreen) => void;
  onToggleTask: (taskId: string) => void;
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good Morning";
  if (hour < 17) return "Good Afternoon";
  return "Good Evening";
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

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const today = getTodayIso();
  const currentMonth = today.slice(0, 7);

  const todayTasks = tasks.filter((t) => t.dueDate === today);
  const displayTasks = todayTasks.length > 0 ? todayTasks : tasks.filter((t) => !t.completed);
  const completedToday = todayTasks.filter((t) => t.completed).length;

  const upcomingReminders = reminders
    .filter((r) => r.active)
    .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt))
    .slice(0, 3);

  const todaySteps = fitnessLogs
    .filter((l) => l.date === today)
    .reduce((sum, l) => sum + l.steps, 0);
  const todayActiveMin = fitnessLogs
    .filter((l) => l.date === today)
    .reduce((sum, l) => sum + l.durationMinutes, 0);

  const monthExpenses = transactions
    .filter((t) => t.type === "expense" && t.date.startsWith(currentMonth))
    .reduce((sum, t) => sum + t.amount, 0);
  const monthIncome = transactions
    .filter((t) => t.type === "income" && t.date.startsWith(currentMonth))
    .reduce((sum, t) => sum + t.amount, 0);

  const totalStudyMin = studySessions.reduce((sum, s) => sum + s.durationMinutes, 0);

  const formattedDate = now.toLocaleDateString(undefined, {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
  const formattedTime = now.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  const hasAnyActivity =
    tasks.length > 0 ||
    reminders.length > 0 ||
    fitnessLogs.length > 0 ||
    transactions.length > 0 ||
    studySessions.length > 0;

  return (
    <div className="space-y-6">
      {/* Hero Command Deck: Greeting + Animated AI Orb + Life Score */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 rounded-2xl bg-white dark:bg-[#0B1530] border border-slate-200 dark:border-[#1B2B4B] p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-8 relative overflow-hidden">
          <div
            aria-hidden="true"
            className="absolute -right-24 -top-24 w-72 h-72 rounded-full bg-[#1677FF]/10 blur-3xl pointer-events-none"
          />

          <div className="flex-1 space-y-4 text-center md:text-left">
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 text-xs text-slate-500 dark:text-[#9BAAC4]">
              <span>{formattedDate}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular text-slate-700 dark:text-slate-200">
                {formattedTime}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {settings.aiProvider === "offline-demo"
                  ? "Offline Local Mode"
                  : aiConfigured
                  ? `${personality.assistantName} Ready`
                  : "AI Key Unconfigured"}
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
              {getGreeting()}, {settings.userName || "Explorer"}
            </h1>

            <p className="text-sm sm:text-base text-slate-600 dark:text-[#9BAAC4] max-w-xl leading-relaxed">
              Your personal operating system is synchronized. Tap the orb or speak{" "}
              <span className="text-slate-900 dark:text-white font-medium">
                &ldquo;{settings.wakePhrase}&rdquo;
              </span>{" "}
              to issue commands, query documents, or manage your day.
            </p>

            {/* Quick Action Controls */}
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => onNavigateTab("assistant")}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1677FF] hover:bg-[#1262D6] text-white text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Mic className="w-4 h-4" />
                Open Assistant
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab("planner")}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-[#111F42] dark:hover:bg-[#182B59] text-slate-800 dark:text-white border border-slate-200 dark:border-[#243963] text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add Task
              </button>
              <button
                type="button"
                onClick={() => onOpenSubScreen("knowledge")}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-[#111F42] dark:hover:bg-[#182B59] text-slate-800 dark:text-white border border-slate-200 dark:border-[#243963] text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Database className="w-4 h-4" />
                Teach AI
              </button>
              <button
                type="button"
                onClick={() => onOpenSubScreen("personality")}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-[#111F42] dark:hover:bg-[#182B59] text-slate-800 dark:text-white border border-slate-200 dark:border-[#243963] text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Brain className="w-4 h-4" />
                Personality
              </button>
              <PWAInstallButton compact />
            </div>
          </div>

          <div className="shrink-0">
            <AiOrb
              state={orbState}
              audioLevel={audioLevel}
              onClick={onOrbTap}
              size="lg"
            />
          </div>
        </div>

        {/* Daily Life Score Panel */}
        <div className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#0B1530] border border-slate-200 dark:border-[#1B2B4B] p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Daily Life Score
              </h2>
              <p className="text-xs text-slate-500 dark:text-[#9BAAC4]">
                Habit progress across active modules
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab("insights")}
              className="text-xs font-medium text-[#1677FF] dark:text-[#00D9FF] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Details
            </button>
          </div>

          <div className="py-4 flex items-center justify-center">
            <LifeScoreRing breakdown={lifeScore} size={140} />
          </div>

          <div className="space-y-2 border-t border-slate-100 dark:border-[#1B2B4B] pt-3">
            {lifeScore.dimensions
              .filter((d) => d.enabled)
              .slice(0, 3)
              .map((dim) => (
                <div key={dim.key} className="flex items-center justify-between text-xs">
                  <span className="text-slate-600 dark:text-[#9BAAC4]">{dim.label}</span>
                  <span className="font-mono-tabular font-semibold text-slate-900 dark:text-white">
                    {lifeScore.hasData ? `${dim.score}%` : "—"}
                  </span>
                </div>
              ))}
          </div>
        </div>
      </section>

      {/* Life Module Summary Strip (4-column KPI strip) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigateTab("planner")}
          className="text-left rounded-2xl bg-white dark:bg-[#0B1530] border border-slate-200 dark:border-[#1B2B4B] hover:border-[#1677FF]/50 dark:hover:border-[#00D9FF]/50 p-5 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-[#9BAAC4]">
              Today&apos;s Tasks
            </span>
            <CheckCircle2 className="w-4 h-4 text-[#00D9FF]" />
          </div>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-slate-900 dark:text-white">
            {todayTasks.length > 0 ? `${completedToday}/${todayTasks.length}` : `${tasks.length}`}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-[#9BAAC4]">
            {tasks.length === 0 ? "No tasks scheduled yet" : "Open Smart Planner"}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onOpenSubScreen("fitness")}
          className="text-left rounded-2xl bg-white dark:bg-[#0B1530] border border-slate-200 dark:border-[#1B2B4B] hover:border-[#1677FF]/50 dark:hover:border-[#00D9FF]/50 p-5 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-[#9BAAC4]">
              Fitness Activity
            </span>
            <Activity className="w-4 h-4 text-[#1677FF]" />
          </div>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-slate-900 dark:text-white">
            {fitnessLogs.length > 0 ? `${todaySteps.toLocaleString()} steps` : "0 steps"}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-[#9BAAC4]">
            {fitnessLogs.length > 0
              ? `${todayActiveMin}m active · Goal ${fitnessGoal.dailySteps.toLocaleString()}`
              : "Log your first activity"}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onOpenSubScreen("expenses")}
          className="text-left rounded-2xl bg-white dark:bg-[#0B1530] border border-slate-200 dark:border-[#1B2B4B] hover:border-[#1677FF]/50 dark:hover:border-[#00D9FF]/50 p-5 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-[#9BAAC4]">
              Monthly Expenses
            </span>
            <Wallet className="w-4 h-4 text-[#00D9FF]" />
          </div>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-slate-900 dark:text-white">
            ${monthExpenses.toFixed(2)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-[#9BAAC4]">
            {transactions.length > 0
              ? `Income $${monthIncome.toFixed(0)} this month`
              : "Track spending & budgets"}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onOpenSubScreen("study")}
          className="text-left rounded-2xl bg-white dark:bg-[#0B1530] border border-slate-200 dark:border-[#1B2B4B] hover:border-[#1677FF]/50 dark:hover:border-[#00D9FF]/50 p-5 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-[#9BAAC4]">
              Study Progress
            </span>
            <BookOpen className="w-4 h-4 text-[#1677FF]" />
          </div>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-slate-900 dark:text-white">
            {(totalStudyMin / 60).toFixed(1)} hrs
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-[#9BAAC4]">
            {studySessions.length > 0
              ? `${studySessions.length} recorded sessions`
              : "Start a study session"}
          </p>
        </button>
      </section>

      {/* Bottom 2-Column Workspace: Tasks & Reminders + AI Daily Insights */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Today's Tasks & Upcoming Reminders */}
        <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#0B1530] border border-slate-200 dark:border-[#1B2B4B] p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Tasks & Upcoming Reminders
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab("planner")}
              className="text-xs font-medium text-[#1677FF] dark:text-[#00D9FF] hover:underline cursor-pointer"
            >
              Manage all
            </button>
          </div>

          {displayTasks.length === 0 && upcomingReminders.length === 0 ? (
            <div className="py-8 text-center border border-dashed border-slate-200 dark:border-[#1B2B4B] rounded-xl">
              <p className="text-sm text-slate-600 dark:text-[#9BAAC4]">
                Your schedule is clear. Add tasks or ask {personality.assistantName} to create one.
              </p>
              <button
                type="button"
                onClick={() => onNavigateTab("planner")}
                className="mt-3 min-h-[40px] px-4 py-2 rounded-lg bg-[#1677FF] text-white text-xs font-medium hover:bg-[#1262D6] transition-colors cursor-pointer"
              >
                Create First Task
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {displayTasks.slice(0, 4).map((task) => (
                <div
                  key={task.id}
                  className="flex items-center justify-between gap-3 py-2 border-b border-slate-100 dark:border-[#152447] last:border-b-0"
                >
                  <button
                    type="button"
                    onClick={() => onToggleTask(task.id)}
                    className="flex items-center gap-3 text-left min-w-0 flex-1 cursor-pointer"
                  >
                    <span
                      className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                        task.completed
                          ? "bg-[#1677FF] border-[#1677FF] text-white"
                          : "border-slate-300 dark:border-[#2C4473]"
                      }`}
                    >
                      {task.completed && <CheckCircle2 className="w-3.5 h-3.5" />}
                    </span>
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-medium truncate ${
                          task.completed
                            ? "line-through text-slate-400 dark:text-slate-500"
                            : "text-slate-900 dark:text-white"
                        }`}
                      >
                        {task.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-[#9BAAC4]">
                        {task.priority} priority · {task.dueDate}
                        {task.dueTime ? ` at ${task.dueTime}` : ""}
                      </p>
                    </div>
                  </button>
                </div>
              ))}

              {upcomingReminders.length > 0 && (
                <div className="pt-2 space-y-2">
                  <p className="text-xs font-medium text-slate-500 dark:text-[#9BAAC4]">
                    Upcoming Reminders
                  </p>
                  {upcomingReminders.map((rem) => (
                    <div
                      key={rem.id}
                      className="flex items-center justify-between gap-3 text-xs py-1.5 text-slate-700 dark:text-slate-200"
                    >
                      <span className="inline-flex items-center gap-2 truncate">
                        <Bell className="w-3.5 h-3.5 text-[#00D9FF] shrink-0" />
                        <span className="truncate">{rem.title}</span>
                      </span>
                      <span className="font-mono-tabular text-slate-500 dark:text-[#9BAAC4] shrink-0">
                        {rem.scheduledAt.replace("T", " ")}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* AI Daily Insights */}
        <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#0B1530] border border-slate-200 dark:border-[#1B2B4B] p-6 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#00D9FF]" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Daily Insights
              </h2>
            </div>
            <button
              type="button"
              onClick={onRefreshInsights}
              disabled={insightsLoading || !hasAnyActivity || !aiConfigured}
              className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#243963] text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#111F42] disabled:opacity-45 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${insightsLoading ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>

          {!hasAnyActivity ? (
            <div className="py-6 text-sm text-slate-600 dark:text-[#9BAAC4] leading-relaxed">
              No personal activity data has been recorded yet. Log tasks, steps, expenses, or study sessions and MyLife AI will generate insights grounded strictly in your real progress.
            </div>
          ) : dailyInsights && dailyInsights.items.length > 0 ? (
            <ul className="space-y-3">
              {dailyInsights.items.map((line, i) => (
                <li
                  key={i}
                  className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed pb-3 border-b border-slate-100 dark:border-[#152447] last:border-b-0 last:pb-0"
                >
                  {line}
                </li>
              ))}
            </ul>
          ) : (
            <div className="py-4 space-y-3 text-sm text-slate-600 dark:text-[#9BAAC4]">
              <p>
                Real summary: {tasks.filter((t) => t.completed).length} tasks completed,{" "}
                {todaySteps.toLocaleString()} steps today, {studySessions.length} study sessions logged.
              </p>
              {aiConfigured && (
                <button
                  type="button"
                  onClick={onRefreshInsights}
                  disabled={insightsLoading}
                  className="min-h-[40px] px-4 py-2 rounded-lg bg-[#1677FF] text-white text-xs font-medium hover:bg-[#1262D6] transition-colors cursor-pointer"
                >
                  {insightsLoading ? "Analyzing..." : "Generate AI Insights"}
                </button>
              )}
            </div>
          )}

          <p className="text-[11px] text-slate-400 dark:text-[#9BAAC4]/70">
            Insights reflect recorded activity only.
          </p>
        </div>
      </section>
    </div>
  );
};
