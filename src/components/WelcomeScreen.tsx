import React, { useState } from "react";
import { ArrowRight, Moon, ShieldCheck, Sun, User } from "lucide-react";
import type { AccentPaletteId, IconDesignId } from "../types/mylife";
import { BrandLogo } from "./BrandLogo";

interface WelcomeScreenProps {
  initialName: string;
  theme: "dark" | "light";
  iconDesign?: IconDesignId;
  accentPalette?: AccentPaletteId;
  onToggleTheme: (next: "dark" | "light") => void;
  onGoogleSignIn: () => Promise<void>;
  onContinueGuest: (name: string) => void;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  initialName,
  theme,
  iconDesign = "orbit",
  accentPalette = "neon-duo",
  onToggleTheme,
  onGoogleSignIn,
  onContinueGuest,
}) => {
  const [guestName, setGuestName] = useState(
    initialName && initialName !== "Explorer" ? initialName : ""
  );
  const [showGuestForm, setShowGuestForm] = useState(false);
  const [loadingGoogle, setLoadingGoogle] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const handleGoogleClick = async () => {
    setAuthError(null);
    setLoadingGoogle(true);
    try {
      await onGoogleSignIn();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Google sign-in could not be completed.";
      setAuthError(msg);
    } finally {
      setLoadingGoogle(false);
    }
  };

  const handleGuestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onContinueGuest(guestName.trim() || "Explorer");
  };

  return (
    <div className="min-h-screen app-glass-canvas text-slate-900 dark:text-white flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md glass-card p-7 sm:p-8 space-y-6">
        {/* Top Row: Theme Switch */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BrandLogo size={40} design={iconDesign} palette={accentPalette} />
            <div>
              <h1 className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                MyLife AI
              </h1>
              <p className="text-xs text-slate-500 dark:text-[#9BAAC4]">
                Personal Life OS
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onToggleTheme(theme === "dark" ? "light" : "dark")}
            aria-label="Toggle color theme"
            className="min-h-[40px] min-w-[40px] rounded-2xl glass-subcard flex items-center justify-center text-slate-700 dark:text-slate-200 hover:opacity-90 transition-opacity cursor-pointer"
          >
            {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        {/* Intro Copy */}
        <div className="space-y-2">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
            Your Life. Your Intelligence. Your Control.
          </h2>
          <p className="text-sm text-slate-600 dark:text-[#9BAAC4] leading-relaxed">
            Sign in with Google to personalize your workspace, or continue locally without an account. Tasks, trackers, and documents stay stored on your device.
          </p>
        </div>

        {/* Error notice */}
        {authError && (
          <div className="p-3.5 rounded-2xl bg-red-50/90 dark:bg-red-950/50 border border-red-200 dark:border-red-800/70 text-xs text-red-700 dark:text-red-200 leading-relaxed">
            {authError}
          </div>
        )}

        {/* Primary Auth Actions */}
        <div className="space-y-3">
          <button
            type="button"
            disabled={loadingGoogle}
            onClick={handleGoogleClick}
            className="w-full min-h-[48px] px-5 rounded-2xl bg-white dark:bg-white text-slate-900 font-semibold text-sm border border-slate-200 shadow-sm hover:bg-slate-50 active:scale-[0.99] transition-all inline-flex items-center justify-center gap-3 disabled:opacity-60 whitespace-nowrap cursor-pointer"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            {loadingGoogle ? "Signing in with Google..." : "Continue with Google"}
          </button>

          {!showGuestForm ? (
            <button
              type="button"
              onClick={() => setShowGuestForm(true)}
              className="w-full min-h-[48px] px-5 rounded-2xl glass-subcard text-slate-800 dark:text-white text-sm font-medium hover:border-[#1677FF]/50 transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <User className="w-4 h-4 text-[#1677FF] dark:text-[#00D9FF]" />
              Continue as Guest
            </button>
          ) : (
            <form onSubmit={handleGuestSubmit} className="glass-subcard p-4 space-y-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-600 dark:text-[#9BAAC4]">
                  Display Name (optional)
                </label>
                <input
                  type="text"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Explorer"
                  className="w-full min-h-[42px] px-3.5 rounded-xl bg-white/85 dark:bg-[#0B1530]/80 border border-slate-200 dark:border-[#1B2B4B] text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#1677FF]"
                />
              </div>
              <button
                type="submit"
                className="w-full min-h-[44px] px-4 rounded-xl bg-[#1677FF] hover:bg-[#1262D6] text-white text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                Enter Workspace
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>

        {/* Privacy note */}
        <div className="pt-2 border-t border-slate-200/70 dark:border-white/10 flex items-center gap-2.5 text-xs text-slate-500 dark:text-[#9BAAC4]">
          <ShieldCheck className="w-4 h-4 text-[#1677FF] dark:text-[#00D9FF] shrink-0" />
          <span>Local-first storage · Private voice &amp; clap detection</span>
        </div>
      </div>
    </div>
  );
};
