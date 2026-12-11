import React, { useState } from "react";
import { Download, Smartphone, WifiOff } from "lucide-react";
import { useOnlineStatus, usePWAInstall } from "../hooks/usePWAInstall";

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`${
          compact ? "min-h-[40px] px-3.5 text-xs" : "min-h-[44px] px-4 text-sm"
        } py-2 rounded-xl bg-[#00D9FF]/15 hover:bg-[#00D9FF]/25 border border-[#00D9FF]/50 text-[#0F172A] dark:text-[#00D9FF] font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer`}
      >
        <Download className="w-4 h-4" />
        Install App
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowGuide(true)}
          className={`${
            compact ? "min-h-[40px] px-3.5 text-xs" : "min-h-[44px] px-4 text-sm"
          } py-2 rounded-xl border border-slate-200 dark:border-[#243963] text-slate-800 dark:text-white font-medium inline-flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-[#111F42] whitespace-nowrap shrink-0 cursor-pointer`}
        >
          <Smartphone className="w-4 h-4 text-[#00D9FF]" />
          Install on iOS
        </button>

        {showGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#0B1530] border border-slate-200 dark:border-[#1B2B4B] p-6 space-y-4 shadow-xl">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Install MyLife AI on iPhone / iPad
              </h3>
              <ol className="space-y-2 text-sm text-slate-600 dark:text-[#9BAAC4]">
                <li>1. Tap the <strong>Share</strong> icon in Safari&apos;s toolbar.</li>
                <li>2. Scroll down and tap <strong>Add to Home Screen</strong>.</li>
                <li>3. Launch MyLife AI directly from your home screen in standalone mode.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-full min-h-[42px] rounded-xl bg-[#1677FF] text-white text-sm font-medium cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  // Fallback guide for desktop/Android browsers where beforeinstallprompt hasn't fired yet
  if (!compact) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowGuide(true)}
          className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-[#243963] text-slate-800 dark:text-white text-sm font-medium inline-flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-[#111F42] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Smartphone className="w-4 h-4 text-[#00D9FF]" />
          Install to Device
        </button>

        {showGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#0B1530] border border-slate-200 dark:border-[#1B2B4B] p-6 space-y-4 shadow-xl">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Install MyLife AI as Standalone App
              </h3>
              <p className="text-sm text-slate-600 dark:text-[#9BAAC4] leading-relaxed">
                Open this app in Chrome or Edge on Android or Desktop, open the browser menu, and choose <strong>Install app</strong> or <strong>Add to Home screen</strong> to launch MyLife AI without browser chrome and with offline caching.
              </p>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-full min-h-[42px] rounded-xl bg-[#1677FF] text-white text-sm font-medium cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 md:bottom-5 left-4 z-50 flex items-center gap-2 rounded-xl bg-amber-600 text-white px-3.5 py-2 text-xs font-medium shadow-lg">
      <WifiOff className="w-3.5 h-3.5" />
      <span>Offline Mode — Local storage active</span>
    </div>
  );
};
