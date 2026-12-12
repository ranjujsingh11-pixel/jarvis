import React, { useState } from "react";
import {
  Activity,
  ArrowLeft,
  BookOpen,
  Brain,
  Crown,
  Database,
  Download,
  LogOut,
  Mail,
  Mic,
  Moon,
  Palette,
  Shield,
  Sliders,
  Sparkles,
  Sun,
  Trash2,
  Volume2,
  Wallet,
} from "lucide-react";
import type {
  AccentPaletteId,
  AppSettings,
  IconDesignId,
  PersonalityConfig,
  PrimaryTab,
  SubScreen,
  UsageMetrics,
} from "../types/mylife";
import { ACCENT_PALETTES, BrandLogo, ICON_DESIGNS } from "./BrandLogo";
import { PWAInstallButton } from "./PWAInstallButton";

/* ==================== PROFILE HUB ==================== */
interface ProfileViewProps {
  settings: AppSettings;
  personality: PersonalityConfig;
  googleUser: {
    displayName: string | null;
    email: string | null;
    photoURL: string | null;
  } | null;
  stats: {
    tasksCount: number;
    memoriesCount: number;
    docsCount: number;
    sessionsCount: number;
  };
  onGoogleSignIn: () => Promise<void>;
  onSignOut: () => void;
  onNavigateTab: (tab: PrimaryTab) => void;
  onOpenSubScreen: (screen: SubScreen) => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  settings,
  personality,
  googleUser,
  stats,
  onGoogleSignIn,
  onSignOut,
  onNavigateTab,
  onOpenSubScreen,
}) => {
  const modules: {
    screen: SubScreen;
    title: string;
    subtitle: string;
    icon: React.ReactNode;
  }[] = [
    {
      screen: "personality",
      title: "Personality Studio",
      subtitle: `${personality.assistantName} · ${personality.preset} mode`,
      icon: <Sliders className="w-5 h-5 text-[#00D9FF]" />,
    },
    {
      screen: "memory",
      title: "AI Memory System",
      subtitle: `${stats.memoriesCount} stored personal memories`,
      icon: <Brain className="w-5 h-5 text-[#1677FF]" />,
    },
    {
      screen: "knowledge",
      title: "Knowledge Hub",
      subtitle: `${stats.docsCount} indexed documents & notes`,
      icon: <Database className="w-5 h-5 text-[#00D9FF]" />,
    },
    {
      screen: "fitness",
      title: "Fitness Tracker",
      subtitle: "Steps, workouts & daily movement goals",
      icon: <Activity className="w-5 h-5 text-[#1677FF]" />,
    },
    {
      screen: "expenses",
      title: "Expense Tracker",
      subtitle: "Income, spending & monthly budgets",
      icon: <Wallet className="w-5 h-5 text-[#00D9FF]" />,
    },
    {
      screen: "study",
      title: "Study Tracker",
      subtitle: `${stats.sessionsCount} study sessions recorded`,
      icon: <BookOpen className="w-5 h-5 text-[#1677FF]" />,
    },
    {
      screen: "settings",
      title: "Settings & Smart Wake",
      subtitle: "Theme, AI provider, wake word & single-clap activation",
      icon: <Mic className="w-5 h-5 text-[#00D9FF]" />,
    },
    {
      screen: "privacy",
      title: "Privacy & Data Control",
      subtitle: "Microphone permissions, JSON export & data wipe",
      icon: <Shield className="w-5 h-5 text-[#1677FF]" />,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="glass-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          {googleUser?.photoURL ? (
            <img
              src={googleUser.photoURL}
              alt="Google profile avatar"
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-2xl object-cover border border-white/40 dark:border-white/15 shrink-0"
            />
          ) : (
            <div className="w-16 h-16 rounded-2xl glass-subcard flex items-center justify-center shrink-0">
              <BrandLogo
                size={38}
                design={settings.iconDesign}
                palette={settings.accentPalette}
              />
            </div>
          )}
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              {settings.userName || "Explorer"}
            </h1>
            <p className="text-xs text-slate-500 dark:text-[#9BAAC4]">
              {googleUser?.email
                ? `${googleUser.email} · Google Connected`
                : "Local Guest Profile"}{" "}
              · {stats.tasksCount} tasks · {stats.memoriesCount} memories
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <PWAInstallButton />
          {!googleUser ? (
            <button
              type="button"
              onClick={() => void onGoogleSignIn()}
              className="min-h-[44px] px-4 rounded-2xl glass-subcard text-slate-800 dark:text-white text-xs font-medium hover:border-[#1677FF]/50 cursor-pointer whitespace-nowrap"
            >
              Connect Google
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => onOpenSubScreen("settings")}
            className="min-h-[44px] px-4 rounded-2xl bg-[#1677FF] text-white text-xs font-medium hover:bg-[#1262D6] cursor-pointer whitespace-nowrap"
          >
            Configure System
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="min-h-[44px] px-3.5 rounded-2xl glass-subcard text-slate-700 dark:text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 hover:border-red-400/50 cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            {googleUser ? "Sign Out" : "Switch Account"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigateTab("messages")}
          className="text-left p-5 glass-card hover:border-[#4DE6C8] transition-colors space-y-3 cursor-pointer"
        >
          <div className="w-10 h-10 rounded-xl glass-subcard flex items-center justify-center">
            <Mail className="w-5 h-5 text-[#4DE6C8]" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Messages Hub
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-[#9BAAC4] leading-relaxed">
              Gmail inbox AI triage &amp; WhatsApp smart reply queue
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab("autopilot")}
          className="text-left p-5 glass-card hover:border-[#F43F7B] transition-colors space-y-3 cursor-pointer"
        >
          <div className="w-10 h-10 rounded-xl glass-subcard flex items-center justify-center">
            <Moon className="w-5 h-5 text-[#F43F7B]" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Overnight Autopilot
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-[#9BAAC4] leading-relaxed">
              Sleep-window background AI execution &amp; Pro capacity
            </p>
          </div>
        </button>

        {modules.map((mod) => (
          <button
            key={mod.screen}
            type="button"
            onClick={() => onOpenSubScreen(mod.screen)}
            className="text-left p-5 glass-card hover:border-[#1677FF] dark:hover:border-[#00D9FF] transition-colors space-y-3 cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl glass-subcard flex items-center justify-center">
              {mod.icon}
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                {mod.title}
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-[#9BAAC4] leading-relaxed">
                {mod.subtitle}
              </p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

/* ==================== SETTINGS & SMART WAKE ==================== */
interface SettingsViewProps {
  settings: AppSettings;
  usageMetrics: UsageMetrics;
  aiConfigured: boolean;
  micActive: boolean;
  micLevel: number;
  micError: string | null;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  onRequestNotifications: () => void;
  onOpenSubScreen: (screen: SubScreen) => void;
  onBack: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  usageMetrics,
  aiConfigured,
  micActive,
  micLevel,
  micError,
  onUpdateSettings,
  onRequestNotifications,
  onOpenSubScreen,
  onBack,
}) => {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 dark:border-[#243963] flex items-center justify-center text-slate-600 dark:text-[#9BAAC4] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Settings & Smart Wake
          </h1>
          <p className="text-xs text-slate-500 dark:text-[#9BAAC4]">
            Appearance, AI provider configuration, wake phrase, and single-clap controls
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Appearance & Identity */}
        <div className="glass-card p-6 space-y-5">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Appearance & Profile
          </h2>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-600 dark:text-[#9BAAC4]">
              Your Name
            </label>
            <input
              type="text"
              value={settings.userName}
              onChange={(e) => onUpdateSettings({ userName: e.target.value })}
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#070F22] border border-slate-200 dark:border-[#1B2B4B] text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-white">Interface Theme</p>
              <p className="text-xs text-slate-500 dark:text-[#9BAAC4]">
                Switch between Futuristic Dark and Daylight Light mode
              </p>
            </div>
            <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-[#070F22]">
              <button
                type="button"
                onClick={() => onUpdateSettings({ theme: "dark" })}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                  settings.theme === "dark"
                    ? "bg-[#1677FF] text-white"
                    : "text-slate-600 dark:text-[#9BAAC4]"
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                Dark
              </button>
              <button
                type="button"
                onClick={() => onUpdateSettings({ theme: "light" })}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                  settings.theme === "light"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 dark:text-[#9BAAC4]"
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                Light
              </button>
            </div>
          </div>

          {/* Color Preference Swatches */}
          <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-white/10">
            <div className="flex items-center gap-2">
              <Palette className="w-4 h-4 text-[#4DE6C8]" />
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                Accent Color Preference
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {(Object.keys(ACCENT_PALETTES) as AccentPaletteId[]).map((paletteId) => {
                const p = ACCENT_PALETTES[paletteId];
                const active = settings.accentPalette === paletteId;
                return (
                  <button
                    key={paletteId}
                    type="button"
                    onClick={() => onUpdateSettings({ accentPalette: paletteId })}
                    className={`p-2.5 rounded-xl border text-left flex items-center gap-2.5 transition-all cursor-pointer ${
                      active
                        ? "bg-white text-slate-900 border-white shadow-sm"
                        : "glass-subcard text-slate-700 dark:text-slate-200 hover:border-white/25"
                    }`}
                  >
                    <span className="flex items-center -space-x-1 shrink-0">
                      <span
                        className="w-4 h-4 rounded-full border border-white/40"
                        style={{ backgroundColor: p.primary }}
                      />
                      <span
                        className="w-4 h-4 rounded-full border border-white/40"
                        style={{ backgroundColor: p.secondary }}
                      />
                    </span>
                    <span className="text-xs font-semibold truncate">{p.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Flat Logo Icon Design Picker */}
          <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-white/10">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#F43F7B]" />
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                App Icon Design
              </p>
            </div>
            <div className="grid grid-cols-5 gap-2">
              {ICON_DESIGNS.map((item) => {
                const active = settings.iconDesign === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onUpdateSettings({ iconDesign: item.id as IconDesignId })}
                    className={`p-2.5 rounded-xl border flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                      active
                        ? "bg-white text-slate-900 border-white shadow-sm"
                        : "glass-subcard text-slate-600 dark:text-[#9BAAC4] hover:border-white/25"
                    }`}
                  >
                    <BrandLogo
                      size={28}
                      design={item.id}
                      palette={settings.accentPalette}
                    />
                    <span className="text-[10px] font-semibold truncate max-w-full">
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 pt-2 border-t border-slate-100 dark:border-[#152447]">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                Spoken AI Voice Output
              </p>
              <p className="text-xs text-slate-500 dark:text-[#9BAAC4]">
                Speak assistant replies aloud automatically
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.voiceOutputEnabled}
              onChange={(e) => onUpdateSettings({ voiceOutputEnabled: e.target.checked })}
              className="w-5 h-5 accent-[#1677FF]"
            />
          </div>

          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                Desktop/Browser Notifications
              </p>
              <p className="text-xs text-slate-500 dark:text-[#9BAAC4]">
                {settings.notificationsEnabled ? "Alerts permitted" : "Permission required for reminder alerts"}
              </p>
            </div>
            <button
              type="button"
              onClick={onRequestNotifications}
              className="min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-[#243963] text-xs font-medium text-slate-800 dark:text-white cursor-pointer"
            >
              {settings.notificationsEnabled ? "Enabled" : "Enable"}
            </button>
          </div>
        </div>

        {/* AI Provider Configuration */}
        <div className="glass-card p-6 space-y-5">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            AI Intelligence Provider
          </h2>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-600 dark:text-[#9BAAC4]">
              Active Provider
            </label>
            <select
              value={settings.aiProvider}
              onChange={(e) =>
                onUpdateSettings({ aiProvider: e.target.value as AppSettings["aiProvider"] })
              }
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#070F22] border border-slate-200 dark:border-[#1B2B4B] text-sm text-slate-900 dark:text-white"
            >
              <option value="gemini">
                Google Gemini (Server Proxy · {aiConfigured ? "Connected" : "Unconfigured"})
              </option>
              <option value="offline-demo">Offline Local Mode (Deterministic Commands Only)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-600 dark:text-[#9BAAC4]">
              Gemini Model
            </label>
            <select
              value={settings.aiModel}
              onChange={(e) =>
                onUpdateSettings({ aiModel: e.target.value as AppSettings["aiModel"] })
              }
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#070F22] border border-slate-200 dark:border-[#1B2B4B] text-sm text-slate-900 dark:text-white"
            >
              <option value="gemini-4-hydrogen">Gemini 4 Hydrogen (Balanced Reasoning & Tool Calling)</option>
              <option value="gemini-3.5-flash-lite">Gemini 3.5 Flash Lite (Ultra-Low Latency)</option>
            </select>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#070F22] border border-slate-200 dark:border-[#1B2B4B] text-xs text-slate-600 dark:text-[#9BAAC4] leading-relaxed">
            API credentials are managed exclusively on the server side (`GEMINI_API_KEY` environment secret) and never stored in browser storage or client bundles.
          </div>

          {/* Plan Tier & Overnight Sleep Window */}
          <div className="p-4 rounded-2xl glass-subcard space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Crown className="w-4 h-4 text-[#F43F7B]" />
                <span className="text-xs font-semibold text-slate-900 dark:text-white">
                  Plan &amp; Overnight Sleep Window
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({
                    planTier: settings.planTier === "pro" ? "standard" : "pro",
                  })
                }
                style={{ backgroundColor: "var(--accent-primary)", color: "#0F172A" }}
                className="px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer"
              >
                {settings.planTier === "pro" ? "Pro Active" : "Upgrade to Pro"}
              </button>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-[#9BAAC4]">
              Today: {usageMetrics.aiCallsToday} AI calls · {usageMetrics.backgroundTasksDone} background tasks · ~{usageMetrics.minutesSavedEstimate}m saved
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[10px] text-slate-400">Sleep Start</label>
                <input
                  type="time"
                  value={settings.sleepWindowStart}
                  onChange={(e) => onUpdateSettings({ sleepWindowStart: e.target.value })}
                  className="w-full min-h-[36px] px-2.5 rounded-lg glass-card text-xs font-mono-tabular"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-400">Morning Ready</label>
                <input
                  type="time"
                  value={settings.sleepWindowEnd}
                  onChange={(e) => onUpdateSettings({ sleepWindowEnd: e.target.value })}
                  className="w-full min-h-[36px] px-2.5 rounded-lg glass-card text-xs font-mono-tabular"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => onOpenSubScreen("personality")}
              className="min-h-[38px] px-3.5 rounded-xl border border-slate-200 dark:border-[#243963] text-xs font-medium text-slate-800 dark:text-white cursor-pointer"
            >
              Personality Studio
            </button>
            <button
              type="button"
              onClick={() => onOpenSubScreen("memory")}
              className="min-h-[38px] px-3.5 rounded-xl border border-slate-200 dark:border-[#243963] text-xs font-medium text-slate-800 dark:text-white cursor-pointer"
            >
              Memory Settings
            </button>
            <button
              type="button"
              onClick={() => onOpenSubScreen("privacy")}
              className="min-h-[38px] px-3.5 rounded-xl border border-slate-200 dark:border-[#243963] text-xs font-medium text-slate-800 dark:text-white cursor-pointer"
            >
              Privacy & Export
            </button>
          </div>
        </div>

        {/* Smart Wake & Single-Clap Activation */}
        <div className="lg:col-span-2 glass-card p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Smart Wake & Single-Clap Activation
              </h2>
              <p className="text-xs text-slate-500 dark:text-[#9BAAC4]">
                Local audio processing only. Microphone audio is never streamed continuously to the cloud.
              </p>
            </div>
            <span className="text-xs font-mono-tabular text-slate-600 dark:text-[#00D9FF]">
              Mic Status: {micActive ? "Active · Listening Locally" : "Inactive"}
            </span>
          </div>

          {micError && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
              {micError}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Single Clap */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#070F22] border border-slate-200 dark:border-[#1B2B4B] space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-900 dark:text-white">
                  Single-Clap Wake
                </span>
                <input
                  type="checkbox"
                  checked={settings.clapEnabled}
                  onChange={(e) => onUpdateSettings({ clapEnabled: e.target.checked })}
                  className="w-5 h-5 accent-[#1677FF]"
                />
              </div>
              <p className="text-xs text-slate-600 dark:text-[#9BAAC4]">
                One sharp clap lights up the orb and triggers voice command listening.
              </p>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500 dark:text-[#9BAAC4]">Sensitivity</span>
                  <span className="font-mono-tabular text-slate-900 dark:text-white">
                    {settings.clapSensitivity}%
                  </span>
                </div>
                <input
                  type="range"
                  min={15}
                  max={95}
                  value={settings.clapSensitivity}
                  onChange={(e) =>
                    onUpdateSettings({ clapSensitivity: Number(e.target.value) })
                  }
                  className="w-full accent-[#00D9FF]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-slate-500 dark:text-[#9BAAC4]">
                  Cooldown (seconds)
                </label>
                <select
                  value={settings.clapCooldownMs}
                  onChange={(e) =>
                    onUpdateSettings({ clapCooldownMs: Number(e.target.value) })
                  }
                  className="w-full min-h-[38px] px-2.5 rounded-lg bg-white dark:bg-[#0B1530] border border-slate-200 dark:border-[#1B2B4B] text-xs font-mono-tabular text-slate-900 dark:text-white"
                >
                  <option value={1500}>1.5s</option>
                  <option value={2500}>2.5s</option>
                  <option value={4000}>4.0s</option>
                  <option value={6000}>6.0s</option>
                </select>
              </div>

              {/* Live Audio Level Meter */}
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] text-slate-500 dark:text-[#9BAAC4]">
                  <span className="inline-flex items-center gap-1">
                    <Volume2 className="w-3 h-3" />
                    Input Level
                  </span>
                  <span className="font-mono-tabular">{micLevel}%</span>
                </div>
                <div className="h-2 rounded-full bg-slate-200 dark:bg-[#0B1530] overflow-hidden">
                  <div
                    style={{ width: `${micLevel}%` }}
                    className="h-full rounded-full bg-gradient-to-r from-[#1677FF] to-[#00D9FF] transition-all duration-75"
                  />
                </div>
              </div>
            </div>

            {/* Wake Word */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#070F22] border border-slate-200 dark:border-[#1B2B4B] space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-900 dark:text-white">
                  Wake Phrase
                </span>
                <input
                  type="checkbox"
                  checked={settings.wakeWordEnabled}
                  onChange={(e) => onUpdateSettings({ wakeWordEnabled: e.target.checked })}
                  className="w-5 h-5 accent-[#1677FF]"
                />
              </div>
              <p className="text-xs text-slate-600 dark:text-[#9BAAC4]">
                Responds to &ldquo;Hey MyLife&rdquo;, &ldquo;Hello MyLife&rdquo;, or your custom phrase.
              </p>

              <div className="space-y-1.5">
                <label className="text-xs text-slate-500 dark:text-[#9BAAC4]">
                  Custom Wake Phrase
                </label>
                <input
                  type="text"
                  value={settings.wakePhrase}
                  onChange={(e) => onUpdateSettings({ wakePhrase: e.target.value })}
                  placeholder="Hey MyLife"
                  className="w-full min-h-[38px] px-3 rounded-lg bg-white dark:bg-[#0B1530] border border-slate-200 dark:border-[#1B2B4B] text-xs text-slate-900 dark:text-white"
                />
              </div>
            </div>

            {/* Always Ready Mode */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#070F22] border border-slate-200 dark:border-[#1B2B4B] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-900 dark:text-white">
                  Always Ready Mode
                </span>
                <input
                  type="checkbox"
                  checked={settings.alwaysReadyMode}
                  onChange={(e) =>
                    onUpdateSettings({
                      alwaysReadyMode: e.target.checked,
                      clapEnabled: e.target.checked ? true : settings.clapEnabled,
                    })
                  }
                  className="w-5 h-5 accent-[#1677FF]"
                />
              </div>
              <p className="text-xs text-slate-600 dark:text-[#9BAAC4] leading-relaxed">
                Keeps local wake listeners armed while this tab is open. Turning this off immediately releases the microphone stream.
              </p>
              <p className="text-[11px] text-slate-500 dark:text-[#9BAAC4] leading-relaxed">
                OS Notice: On Android or mobile browsers, background OS restrictions or force-stopping the app will suspend microphone access until reopened.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ==================== PRIVACY & DATA CONTROL ==================== */
interface PrivacyViewProps {
  onExportData: () => void;
  onWipeAllData: () => void;
  onBack: () => void;
}

export const PrivacyView: React.FC<PrivacyViewProps> = ({
  onExportData,
  onWipeAllData,
  onBack,
}) => {
  const [confirmWipe, setConfirmWipe] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 dark:border-[#243963] flex items-center justify-center text-slate-600 dark:text-[#9BAAC4] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Privacy & Data Controls
          </h1>
          <p className="text-xs text-slate-500 dark:text-[#9BAAC4]">
            Your Life. Your Intelligence. Your Control.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="glass-card p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Privacy Guarantees
          </h2>
          <ul className="space-y-2.5 text-sm text-slate-600 dark:text-[#9BAAC4] leading-relaxed">
            <li>• All tasks, reminders, fitness logs, expenses, study records, memories, and Knowledge Hub files live locally in your browser&apos;s IndexedDB store.</li>
            <li>• Single-clap detection runs 100% locally via Web Audio API RMS &amp; frequency analysis—no raw microphone audio is streamed continuously to any server.</li>
            <li>• When Gemini AI is invoked, only your prompt, selected attachment, relevant retrieved chunks, and approved context summary are transmitted over HTTPS via the server proxy.</li>
            <li>• You can inspect, edit, or delete individual AI memories at any time.</li>
          </ul>
        </div>

        <div className="glass-card p-6 space-y-5">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Data Portability & Erasure
          </h2>

          <button
            type="button"
            onClick={onExportData}
            className="w-full min-h-[44px] px-4 rounded-xl bg-[#1677FF] hover:bg-[#1262D6] text-white text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export All Data (JSON)
          </button>

          <div className="pt-4 border-t border-slate-100 dark:border-[#152447] space-y-3">
            <p className="text-xs text-slate-600 dark:text-[#9BAAC4]">
              Permanently erase all tasks, reminders, fitness logs, transactions, study records, memories, Knowledge Hub documents, and chat history from local storage.
            </p>

            {!confirmWipe ? (
              <button
                type="button"
                onClick={() => setConfirmWipe(true)}
                className="w-full min-h-[44px] px-4 rounded-xl border border-red-300 dark:border-red-800/70 text-red-600 dark:text-red-400 text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                Delete All Local Data
              </button>
            ) : (
              <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 space-y-3">
                <p className="text-xs font-medium text-red-800 dark:text-red-200">
                  Are you sure? This permanently erases your local MyLife AI database.
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onWipeAllData();
                      setConfirmWipe(false);
                    }}
                    className="min-h-[38px] px-4 rounded-lg bg-red-600 text-white text-xs font-medium cursor-pointer"
                  >
                    Confirm Delete Everything
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmWipe(false)}
                    className="min-h-[38px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
