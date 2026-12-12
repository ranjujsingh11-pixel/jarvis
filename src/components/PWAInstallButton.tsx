import React, { useState } from "react";
import { Download, ExternalLink, Smartphone, WifiOff, X } from "lucide-react";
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

  const inIframe =
    typeof window !== "undefined" && window.self !== window.top;

  const buttonClass = compact
    ? "min-h-[36px] px-3 rounded-full glass-subcard text-xs font-semibold text-slate-900 dark:text-white inline-flex items-center gap-1.5 hover:bg-white/25 transition-all whitespace-nowrap shrink-0 cursor-pointer"
    : "min-h-[44px] px-4 py-2 rounded-2xl glass-subcard text-slate-900 dark:text-white text-sm font-medium inline-flex items-center gap-2 hover:bg-white/25 transition-all whitespace-nowrap shrink-0 cursor-pointer";

  const handlePrimaryTap = async () => {
    if (isInstallable) {
      const ok = await install();
      if (ok) return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handlePrimaryTap()}
        className={buttonClass}
        title="Install MyLife AI on Phone or Desktop"
      >
        {isInstallable ? (
          <Download className="w-3.5 h-3.5 text-[#4DE6C8]" />
        ) : (
          <Smartphone className="w-3.5 h-3.5 text-[#4DE6C8]" />
        )}
        <span>{compact ? "Install" : isIOS ? "Install on iPhone" : "Install on Phone"}</span>
      </button>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-md p-4"
        >
          <div className="w-full max-w-md glass-card p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Install MyLife AI on Your Phone
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="min-h-[32px] min-w-[32px] rounded-full glass-subcard flex items-center justify-center text-slate-500 dark:text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-2 text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                <li>1. Open this app directly in <strong>Safari</strong> (not inside an embedded preview frame).</li>
                <li>2. Tap the <strong>Share</strong> icon in Safari&apos;s bottom bar.</li>
                <li>3. Tap <strong>Add to Home Screen</strong> to install MyLife AI as a standalone app.</li>
              </ol>
            ) : (
              <div className="space-y-3 text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                <div className="p-3.5 rounded-2xl glass-subcard space-y-1.5">
                  <p className="font-semibold text-slate-900 dark:text-white">
                    Option 1 · Browser Web App (Instant)
                  </p>
                  <p className="text-xs text-slate-600 dark:text-[#CBD5E1]">
                    {inIframe
                      ? "Embedded preview frames block direct installation. Open the published app URL directly in Chrome on Android, open the ⋮ menu, and tap Install app / Add to Home screen."
                      : "Open Chrome or Edge's ⋮ menu and tap Install app or Add to Home screen to launch MyLife AI full-screen offline."}
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl glass-subcard space-y-1.5">
                  <p className="font-semibold text-slate-900 dark:text-white">
                    Option 2 · Native Android APK
                  </p>
                  <p className="text-xs text-slate-600 dark:text-[#CBD5E1]">
                    Download the latest <strong>MyLifeAI-android.apk</strong> from GitHub Releases (requires Android 8.0+ and enabling &ldquo;Install unknown apps&rdquo; for your browser/Files). If upgrading from a failed or older signature, uninstall the previous APK first.
                  </p>
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              {typeof window !== "undefined" && (
                <a
                  href={window.location.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[40px] px-4 rounded-xl glass-subcard text-xs font-semibold text-slate-800 dark:text-white inline-flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Open Standalone Tab
                </a>
              )}
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                style={{ backgroundColor: "var(--accent-primary)", color: "#0F172A" }}
                className="min-h-[40px] px-4 rounded-xl text-xs font-semibold cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-24 md:bottom-5 left-4 z-50 flex items-center gap-2 rounded-full bg-amber-500/90 backdrop-blur-md text-slate-950 px-3.5 py-2 text-xs font-semibold shadow-lg">
      <WifiOff className="w-3.5 h-3.5" />
      <span>Offline Mode — Local storage active</span>
    </div>
  );
};
