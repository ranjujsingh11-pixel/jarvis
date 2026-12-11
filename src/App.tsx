import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Bell,
  Home,
  LayoutList,
  Mic,
  Sparkles,
  TrendingUp,
  User,
  X,
} from "lucide-react";
import { AssistantView } from "./components/AssistantView";
import { HomeDashboard } from "./components/HomeDashboard";
import { InsightsView } from "./components/InsightsView";
import {
  KnowledgeHubView,
  MemoryView,
  PersonalityStudioView,
} from "./components/IntelligenceStudios";
import {
  ExpensesView,
  FitnessView,
  StudyView,
} from "./components/LifeTrackers";
import { PlannerModule } from "./components/PlannerModule";
import {
  PrivacyView,
  ProfileView,
  SettingsView,
} from "./components/ProfileAndSettings";
import { OfflineIndicator } from "./components/PWAInstallButton";
import {
  clearAllStoredData,
  DEFAULT_SNAPSHOT,
  exportSnapshotAsJson,
  loadSnapshot,
  MyLifeDataSnapshot,
  saveSnapshot,
} from "./db/mylifeDb";
import {
  extractDocumentTextViaAI,
  fetchAIStatus,
  fetchDailyInsightsFromAI,
  sendChatToAI,
} from "./services/aiClient";
import { SingleClapDetector } from "./services/clapDetector";
import {
  playActivationChime,
  VoiceAssistantController,
} from "./services/voiceService";
import type {
  AppSettings,
  ChatMessage,
  ExecutedToolAction,
  FitnessGoal,
  FitnessLog,
  LifeScoreCategories,
  MemoryCategory,
  MemoryEntry,
  OrbState,
  PendingMemoryProposal,
  PersonalityConfig,
  PrimaryTab,
  ReminderItem,
  StudySession,
  SubScreen,
  TaskItem,
  Transaction,
} from "./types/mylife";
import { calculateLifeScore, getTodayIso } from "./utils/lifeScore";
import { chunkDocumentContent, retrieveRelevantChunks } from "./utils/rag";

function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export default function App() {
  const [snapshot, setSnapshot] = useState<MyLifeDataSnapshot>(DEFAULT_SNAPSHOT);
  const [hydrated, setHydrated] = useState(false);

  const [activeTab, setActiveTab] = useState<PrimaryTab>("home");
  const [subScreen, setSubScreen] = useState<SubScreen>("none");

  const [orbState, setOrbState] = useState<OrbState>("idle");
  const [audioLevel, setAudioLevel] = useState(0);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [micActive, setMicActive] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);

  const [aiConfigured, setAiConfigured] = useState(false);
  const [aiStatusMessage, setAiStatusMessage] = useState("Checking AI provider...");
  const [insightsLoading, setInsightsLoading] = useState(false);
  const [pendingMemories, setPendingMemories] = useState<PendingMemoryProposal[]>([]);
  const [bannerToast, setBannerToast] = useState<string | null>(null);

  const voiceRef = useRef<VoiceAssistantController | null>(null);
  const clapRef = useRef<SingleClapDetector | null>(null);
  const snapshotRef = useRef<MyLifeDataSnapshot>(snapshot);
  snapshotRef.current = snapshot;

  const showToast = useCallback((msg: string) => {
    setBannerToast(msg);
    setTimeout(() => {
      setBannerToast((curr) => (curr === msg ? null : curr));
    }, 4500);
  }, []);

  // Load persisted data & check server AI status
  useEffect(() => {
    let mounted = true;
    loadSnapshot().then((loaded) => {
      if (!mounted) return;
      setSnapshot(loaded);
      setHydrated(true);
    });
    fetchAIStatus().then((status) => {
      if (!mounted) return;
      setAiConfigured(status.configured);
      setAiStatusMessage(status.message);
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Persist snapshot updates after hydration
  useEffect(() => {
    if (!hydrated) return;
    saveSnapshot(snapshot);
  }, [snapshot, hydrated]);

  // Sync Dark / Light mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (snapshot.settings.theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [snapshot.settings.theme]);

  // Initialize voice controller
  useEffect(() => {
    voiceRef.current = new VoiceAssistantController();
    return () => {
      voiceRef.current?.stopCommandCapture();
      voiceRef.current?.stopWakeWordListener();
      voiceRef.current?.stopSpeaking();
      clapRef.current?.stop();
    };
  }, []);

  // Reminder alert scheduler
  useEffect(() => {
    const checkReminders = () => {
      const nowIso = new Date().toISOString().slice(0, 16);
      setSnapshot((prev) => {
        let changed = false;
        const nextReminders = prev.reminders.map((r) => {
          if (r.active && !r.notified && r.scheduledAt <= nowIso) {
            changed = true;
            showToast(`Reminder: ${r.title}`);
            if (
              prev.settings.notificationsEnabled &&
              typeof Notification !== "undefined" &&
              Notification.permission === "granted"
            ) {
              new Notification("MyLife AI Reminder", { body: r.title });
            }
            return { ...r, notified: r.recurring === "none" };
          }
          return r;
        });
        return changed ? { ...prev, reminders: nextReminders } : prev;
      });
    };
    const id = setInterval(checkReminders, 20000);
    return () => clearInterval(id);
  }, [showToast]);

  const navigateTarget = useCallback((target: string) => {
    const clean = target.toLowerCase().trim();
    const tabs: PrimaryTab[] = ["home", "planner", "assistant", "insights", "profile"];
    const subs: SubScreen[] = [
      "personality",
      "memory",
      "knowledge",
      "fitness",
      "expenses",
      "study",
      "settings",
      "privacy",
    ];
    if (tabs.includes(clean as PrimaryTab)) {
      setActiveTab(clean as PrimaryTab);
      setSubScreen("none");
    } else if (subs.includes(clean as SubScreen)) {
      setSubScreen(clean as SubScreen);
    }
  }, []);

  const executeToolActions = useCallback(
    (actions: ExecutedToolAction[]): string[] => {
      const descriptions: string[] = [];
      const today = getTodayIso();

      for (const act of actions) {
        const args = act.args || {};
        switch (act.name) {
          case "create_task": {
            const title = String(args.title || "").trim();
            if (!title) break;
            const priority = (["low", "medium", "high"].includes(String(args.priority))
              ? String(args.priority)
              : "medium") as "low" | "medium" | "high";
            const newTask: TaskItem = {
              id: uid("task"),
              title,
              notes: String(args.notes || ""),
              priority,
              dueDate: String(args.dueDate || today),
              dueTime: String(args.dueTime || ""),
              completed: false,
              createdAt: new Date().toISOString(),
            };
            setSnapshot((prev) => ({ ...prev, tasks: [newTask, ...prev.tasks] }));
            descriptions.push(`Created task "${title}"`);
            break;
          }
          case "complete_task": {
            const q = String(args.titleQuery || "").toLowerCase();
            if (!q) break;
            let matchedTitle = "";
            setSnapshot((prev) => ({
              ...prev,
              tasks: prev.tasks.map((t) => {
                if (!t.completed && t.title.toLowerCase().includes(q) && !matchedTitle) {
                  matchedTitle = t.title;
                  return { ...t, completed: true, completedAt: new Date().toISOString() };
                }
                return t;
              }),
            }));
            descriptions.push(
              matchedTitle ? `Completed task "${matchedTitle}"` : `Checked tasks matching "${q}"`
            );
            break;
          }
          case "create_reminder": {
            const title = String(args.title || "").trim();
            if (!title) break;
            const recurring = (["none", "daily", "weekly"].includes(String(args.recurring))
              ? String(args.recurring)
              : "none") as "none" | "daily" | "weekly";
            const rem: ReminderItem = {
              id: uid("rem"),
              title,
              scheduledAt: String(args.scheduledAt || `${today}T18:00`),
              recurring,
              active: true,
              notified: false,
              createdAt: new Date().toISOString(),
            };
            setSnapshot((prev) => ({ ...prev, reminders: [rem, ...prev.reminders] }));
            descriptions.push(`Scheduled reminder "${title}"`);
            break;
          }
          case "log_expense": {
            const amount = Number(args.amount);
            if (!amount || amount <= 0) break;
            const txType = String(args.type) === "income" ? "income" : "expense";
            const category = String(args.category || "Other");
            const tx: Transaction = {
              id: uid("tx"),
              type: txType,
              amount,
              category,
              description: String(args.description || category),
              date: today,
              createdAt: new Date().toISOString(),
            };
            setSnapshot((prev) => ({ ...prev, transactions: [tx, ...prev.transactions] }));
            descriptions.push(`Logged ${txType} $${amount.toFixed(2)} (${category})`);
            break;
          }
          case "log_fitness": {
            const steps = Math.max(0, Number(args.steps) || 0);
            const durationMinutes = Math.max(0, Number(args.durationMinutes) || 0);
            const activityType = String(args.activityType || "Walking");
            const log: FitnessLog = {
              id: uid("fit"),
              date: today,
              steps,
              activityType,
              durationMinutes,
              calories: Math.round(steps * 0.04 + durationMinutes * 5),
              notes: String(args.notes || ""),
              createdAt: new Date().toISOString(),
            };
            setSnapshot((prev) => ({ ...prev, fitnessLogs: [log, ...prev.fitnessLogs] }));
            descriptions.push(
              `Logged ${activityType}${steps ? ` (${steps.toLocaleString()} steps)` : ""}`
            );
            break;
          }
          case "log_study_session": {
            const subjectName = String(args.subjectName || "General").trim();
            const durationMinutes = Math.max(1, Number(args.durationMinutes) || 30);
            const topic = String(args.topic || "Study Session");
            setSnapshot((prev) => {
              let subject = prev.studySubjects.find(
                (s) => s.name.toLowerCase() === subjectName.toLowerCase()
              );
              const nextSubjects = [...prev.studySubjects];
              if (!subject) {
                subject = {
                  id: uid("sub"),
                  name: subjectName,
                  targetHours: 5,
                  accentColor: "#1677FF",
                };
                nextSubjects.push(subject);
              }
              const session: StudySession = {
                id: uid("study"),
                subjectId: subject.id,
                subjectName: subject.name,
                durationMinutes,
                topic,
                notes: "",
                date: today,
                createdAt: new Date().toISOString(),
              };
              return {
                ...prev,
                studySubjects: nextSubjects,
                studySessions: [session, ...prev.studySessions],
              };
            });
            descriptions.push(`Logged ${durationMinutes}m study for ${subjectName}`);
            break;
          }
          case "save_memory": {
            const catRaw = String(args.category || "personal");
            const category = (["personal", "activity", "learning", "conversation"].includes(catRaw)
              ? catRaw
              : "personal") as MemoryCategory;
            const title = String(args.title || "Note").trim();
            const content = String(args.content || "").trim();
            if (!content) break;

            const mode = snapshotRef.current.settings.memoryMode;
            if (mode === "auto") {
              const now = new Date().toISOString();
              const entry: MemoryEntry = {
                id: uid("mem"),
                category,
                title,
                content,
                source: "auto",
                createdAt: now,
                updatedAt: now,
              };
              setSnapshot((prev) => ({ ...prev, memories: [entry, ...prev.memories] }));
              descriptions.push(`Saved memory "${title}"`);
            } else if (mode === "ask") {
              setPendingMemories((prev) => [
                ...prev,
                { id: uid("prop"), category, title, content },
              ]);
              descriptions.push(`Requested permission to remember "${title}"`);
            }
            break;
          }
          case "navigate_to": {
            const screen = String(args.screen || "");
            if (screen) {
              navigateTarget(screen);
              descriptions.push(`Opened ${screen}`);
            }
            break;
          }
          default:
            break;
        }
      }
      return descriptions;
    },
    [navigateTarget]
  );

  const buildContextSummary = useCallback((snap: MyLifeDataSnapshot): string => {
    const today = getTodayIso();
    const todayTasks = snap.tasks.filter((t) => t.dueDate === today);
    const pendingTasks = snap.tasks.filter((t) => !t.completed);
    const activeReminders = snap.reminders.filter((r) => r.active);
    const todaySteps = snap.fitnessLogs
      .filter((l) => l.date === today)
      .reduce((s, l) => s + l.steps, 0);
    const month = today.slice(0, 7);
    const monthExp = snap.transactions
      .filter((t) => t.type === "expense" && t.date.startsWith(month))
      .reduce((s, t) => s + t.amount, 0);
    const monthInc = snap.transactions
      .filter((t) => t.type === "income" && t.date.startsWith(month))
      .reduce((s, t) => s + t.amount, 0);
    const studyMin = snap.studySessions.reduce((s, x) => s + x.durationMinutes, 0);

    return [
      `Current Date: ${today}`,
      `User Name: ${snap.settings.userName}`,
      `Total Tasks: ${snap.tasks.length} (${todayTasks.length} due today, ${pendingTasks.length} pending)`,
      pendingTasks.length > 0
        ? `Pending Task Titles: ${pendingTasks.slice(0, 6).map((t) => `${t.title} [${t.priority}]`).join("; ")}`
        : "Pending Tasks: None",
      `Active Reminders: ${activeReminders.length}${activeReminders.length ? ` (${activeReminders.slice(0, 4).map((r) => `${r.title} at ${r.scheduledAt}`).join("; ")})` : ""}`,
      `Fitness Today: ${todaySteps} steps (Goal: ${snap.fitnessGoal.dailySteps})`,
      `Finances This Month (${month}): Expenses $${monthExp.toFixed(2)}, Income $${monthInc.toFixed(2)}`,
      `Study Sessions Logged: ${snap.studySessions.length} (${(studyMin / 60).toFixed(1)} hours total)`,
    ].join("\n");
  }, []);

  const speakResponse = useCallback(
    async (text: string, personality: PersonalityConfig) => {
      if (!snapshotRef.current.settings.voiceOutputEnabled || !voiceRef.current) return;
      await voiceRef.current.speakText({
        text,
        voiceName: personality.voiceName,
        style: personality.tone,
        useCloudTts: aiConfigured && snapshotRef.current.settings.aiProvider === "gemini",
        onStart: () => setOrbState("speaking"),
        onEnd: () => setOrbState("idle"),
      });
    },
    [aiConfigured]
  );

  // Deterministic local command fallback when Offline Mode is chosen or AI is unconfigured
  const tryLocalNavigationOrOfflineReply = useCallback(
    (text: string): { reply: string; handled: boolean } => {
      const lower = text.toLowerCase().trim();
      if (lower.includes("open") || lower.includes("show")) {
        if (lower.includes("planner") || lower.includes("task")) {
          navigateTarget("planner");
          return { reply: "Certainly. Opening your Smart Planner.", handled: true };
        }
        if (lower.includes("expense") || lower.includes("budget") || lower.includes("finance")) {
          navigateTarget("expenses");
          return { reply: "Opening your Expense Tracker.", handled: true };
        }
        if (lower.includes("study")) {
          navigateTarget("study");
          return { reply: "Opening your Study Tracker.", handled: true };
        }
        if (lower.includes("fitness") || lower.includes("step")) {
          navigateTarget("fitness");
          return { reply: "Opening your Fitness Tracker.", handled: true };
        }
        if (lower.includes("knowledge") || lower.includes("document")) {
          navigateTarget("knowledge");
          return { reply: "Opening the Knowledge Hub.", handled: true };
        }
        if (lower.includes("memory")) {
          navigateTarget("memory");
          return { reply: "Opening AI Memory.", handled: true };
        }
        if (lower.includes("personality")) {
          navigateTarget("personality");
          return { reply: "Opening Personality Studio.", handled: true };
        }
        if (lower.includes("setting")) {
          navigateTarget("settings");
          return { reply: "Opening Settings.", handled: true };
        }
      }
      if (lower.includes("how many steps") || lower.includes("steps have i walked")) {
        const today = getTodayIso();
        const steps = snapshotRef.current.fitnessLogs
          .filter((l) => l.date === today)
          .reduce((s, l) => s + l.steps, 0);
        return {
          reply:
            steps > 0
              ? `You have logged ${steps.toLocaleString()} steps today.`
              : "You haven't logged any steps today yet.",
          handled: true,
        };
      }
      if (lower.includes("summarise my day") || lower.includes("summarize my day")) {
        return {
          reply: `Offline summary — ${buildContextSummary(snapshotRef.current)}`,
          handled: true,
        };
      }
      return { reply: "", handled: false };
    },
    [buildContextSummary, navigateTarget]
  );

  const handleSendMessage = useCallback(
    async (
      rawText: string,
      attachment?: { name: string; mimeType: string; base64Data: string }
    ) => {
      const trimmed = rawText.trim();
      if (!trimmed && !attachment) return;

      const snap = snapshotRef.current;
      const userMsg: ChatMessage = {
        id: uid("msg"),
        role: "user",
        content: trimmed || `Analyze ${attachment?.name}`,
        timestamp: new Date().toISOString(),
        attachment: attachment
          ? { name: attachment.name, mimeType: attachment.mimeType }
          : undefined,
      };

      setSnapshot((prev) => ({
        ...prev,
        messages: [...prev.messages, userMsg],
      }));

      // If Offline Demo Mode is explicitly selected or AI is unconfigured
      if (snap.settings.aiProvider === "offline-demo" || !aiConfigured) {
        const local = tryLocalNavigationOrOfflineReply(trimmed);
        const replyText = local.handled
          ? local.reply
          : snap.settings.aiProvider === "offline-demo"
          ? "Offline Local Mode is active. I can open modules (e.g. 'Open my planner', 'Show my expenses') or summarize local logs, while full conversational reasoning requires switching to Gemini."
          : `Gemini AI is currently unconfigured (${aiStatusMessage}). Local navigation commands like "Open my planner" still operate offline.`;

        const assistantMsg: ChatMessage = {
          id: uid("msg"),
          role: "assistant",
          content: replyText,
          timestamp: new Date().toISOString(),
          error: !local.handled && !aiConfigured,
        };
        setSnapshot((prev) => ({
          ...prev,
          messages: [...prev.messages, assistantMsg],
        }));
        await speakResponse(replyText, snap.personality);
        return;
      }

      setOrbState("processing");
      try {
        const ragChunks = retrieveRelevantChunks(trimmed, snap.knowledgeChunks, 4);
        const history = snap.messages.slice(-10).map((m) => ({
          role: m.role,
          content: m.content,
        }));

        const result = await sendChatToAI({
          providerId: snap.settings.aiProvider,
          message: trimmed,
          history,
          personality: snap.personality,
          model: snap.settings.aiModel,
          memories: snap.memories.map((m) => ({
            category: m.category,
            title: m.title,
            content: m.content,
          })),
          ragChunks,
          contextSummary: buildContextSummary(snap),
          attachment,
        });

        const executedDescriptions = executeToolActions(result.actions || []);

        const assistantMsg: ChatMessage = {
          id: uid("msg"),
          role: "assistant",
          content: result.reply,
          timestamp: new Date().toISOString(),
          citations: result.citations && result.citations.length > 0 ? result.citations : undefined,
          actionsExecuted: executedDescriptions.length > 0 ? executedDescriptions : undefined,
        };

        setSnapshot((prev) => ({
          ...prev,
          messages: [...prev.messages, assistantMsg],
        }));

        setOrbState("idle");
        await speakResponse(result.reply, snap.personality);
      } catch (err) {
        setOrbState("error");
        const msg = err instanceof Error ? err.message : "Failed to reach AI provider.";
        const errorMsg: ChatMessage = {
          id: uid("msg"),
          role: "assistant",
          content: `AI Error: ${msg}`,
          timestamp: new Date().toISOString(),
          error: true,
        };
        setSnapshot((prev) => ({
          ...prev,
          messages: [...prev.messages, errorMsg],
        }));
        setTimeout(() => setOrbState("idle"), 2600);
      }
    },
    [
      aiConfigured,
      aiStatusMessage,
      buildContextSummary,
      executeToolActions,
      speakResponse,
      tryLocalNavigationOrOfflineReply,
    ]
  );

  const startVoiceCapture = useCallback(() => {
    if (!voiceRef.current) return;
    setMicError(null);
    setInterimTranscript("");
    setOrbState("listening");
    const ok = voiceRef.current.startCommandCapture({
      language: snapshotRef.current.personality.language,
      onInterim: (text) => setInterimTranscript(text),
      onFinal: (finalText) => {
        setInterimTranscript("");
        setOrbState("idle");
        handleSendMessage(finalText);
      },
      onError: (msg) => {
        setMicError(msg);
        setInterimTranscript("");
        setOrbState("error");
        setTimeout(() => setOrbState("idle"), 2000);
      },
      onEnd: () => {
        setOrbState((curr) => (curr === "listening" ? "idle" : curr));
      },
    });
    if (!ok) {
      setOrbState("error");
      setTimeout(() => setOrbState("idle"), 2000);
    }
  }, [handleSendMessage]);

  const stopVoiceCapture = useCallback(() => {
    voiceRef.current?.stopCommandCapture();
    setInterimTranscript("");
    setOrbState("idle");
  }, []);

  const handleHandsFreeTrigger = useCallback(
    async (trailingCommand?: string) => {
      playActivationChime();
      showToast("MyLife AI activated");
      if (trailingCommand) {
        await handleSendMessage(trailingCommand);
        return;
      }
      await speakResponse("Yes, I'm listening. How may I help?", snapshotRef.current.personality);
      startVoiceCapture();
    },
    [handleSendMessage, showToast, speakResponse, startVoiceCapture]
  );

  // Manage Single-Clap Detector lifecycle
  useEffect(() => {
    if (!hydrated) return;
    const shouldClapRun = snapshot.settings.clapEnabled || snapshot.settings.alwaysReadyMode;

    if (shouldClapRun) {
      if (!clapRef.current) {
        clapRef.current = new SingleClapDetector({
          sensitivity: snapshot.settings.clapSensitivity,
          cooldownMs: snapshot.settings.clapCooldownMs,
          onClapDetected: () => handleHandsFreeTrigger(),
          onLevelChange: (lvl) => setAudioLevel(lvl),
          onError: (msg) => {
            setMicError(msg);
            setMicActive(false);
          },
        });
      } else {
        clapRef.current.updateOptions({
          sensitivity: snapshot.settings.clapSensitivity,
          cooldownMs: snapshot.settings.clapCooldownMs,
          onClapDetected: () => handleHandsFreeTrigger(),
        });
      }
      clapRef.current.start().then(() => {
        setMicActive(Boolean(clapRef.current?.isRunning()));
      });
    } else {
      clapRef.current?.stop();
      setMicActive(false);
      setAudioLevel(0);
    }
  }, [
    hydrated,
    snapshot.settings.clapEnabled,
    snapshot.settings.alwaysReadyMode,
    snapshot.settings.clapSensitivity,
    snapshot.settings.clapCooldownMs,
    handleHandsFreeTrigger,
  ]);

  // Manage Wake-Phrase Listener lifecycle
  useEffect(() => {
    if (!hydrated || !voiceRef.current) return;
    const shouldWakeRun = snapshot.settings.wakeWordEnabled || snapshot.settings.alwaysReadyMode;

    if (shouldWakeRun) {
      voiceRef.current.startWakeWordListener({
        wakePhrase: snapshot.settings.wakePhrase,
        language: snapshot.personality.language,
        onWakeDetected: (trailing) => handleHandsFreeTrigger(trailing),
        onError: (msg) => setMicError(msg),
      });
    } else {
      voiceRef.current.stopWakeWordListener();
    }
  }, [
    hydrated,
    snapshot.settings.wakeWordEnabled,
    snapshot.settings.alwaysReadyMode,
    snapshot.settings.wakePhrase,
    snapshot.personality.language,
    handleHandsFreeTrigger,
  ]);

  const lifeScore = useMemo(
    () =>
      calculateLifeScore({
        tasks: snapshot.tasks,
        fitnessLogs: snapshot.fitnessLogs,
        fitnessGoal: snapshot.fitnessGoal,
        transactions: snapshot.transactions,
        studySubjects: snapshot.studySubjects,
        studySessions: snapshot.studySessions,
        memories: snapshot.memories,
        enabled: snapshot.settings.lifeScoreCategories,
      }),
    [snapshot]
  );

  const handleRefreshInsights = async () => {
    if (!lifeScore.hasData || !aiConfigured) return;
    setInsightsLoading(true);
    try {
      const items = await fetchDailyInsightsFromAI({
        providerId: snapshot.settings.aiProvider,
        summaryPayload: buildContextSummary(snapshot),
        personality: snapshot.personality,
        model: snapshot.settings.aiModel,
      });
      setSnapshot((prev) => ({
        ...prev,
        dailyInsights: {
          generatedAt: new Date().toISOString(),
          items,
        },
      }));
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to refresh insights.");
    } finally {
      setInsightsLoading(false);
    }
  };

  const handleRequestNotifications = async () => {
    if (typeof Notification === "undefined") {
      showToast("Notifications are not supported in this browser.");
      return;
    }
    const perm = await Notification.requestPermission();
    setSnapshot((prev) => ({
      ...prev,
      settings: { ...prev.settings, notificationsEnabled: perm === "granted" },
    }));
  };

  const handleExportData = () => {
    const json = exportSnapshotAsJson(snapshot);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mylife-ai-backup-${getTodayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Exported MyLife AI backup JSON.");
  };

  const handleWipeAllData = async () => {
    const clean = await clearAllStoredData();
    setSnapshot(clean);
    setPendingMemories([]);
    showToast("All local data erased.");
  };

  const updateSettings = (partial: Partial<AppSettings>) => {
    setSnapshot((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...partial },
    }));
  };

  const navItems: { id: PrimaryTab; label: string; icon: React.ReactNode }[] = [
    { id: "home", label: "Home", icon: <Home className="w-5 h-5" /> },
    { id: "planner", label: "Planner", icon: <LayoutList className="w-5 h-5" /> },
    { id: "assistant", label: "Assistant", icon: <Sparkles className="w-5 h-5" /> },
    { id: "insights", label: "Insights", icon: <TrendingUp className="w-5 h-5" /> },
    { id: "profile", label: "Profile", icon: <User className="w-5 h-5" /> },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#050B18] text-slate-900 dark:text-white flex flex-col">
      {/* Top Bar Contract: [Brand wordmark] — [5 concise nav links] — [1 primary action] */}
      <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 lg:px-8 bg-white/85 dark:bg-[#050B18]/85 backdrop-blur-md border-b border-slate-200 dark:border-[#1B2B4B] flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => {
            setActiveTab("home");
            setSubScreen("none");
          }}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <img
            src="/src/assets/images/mylife_app_icon_1796991965933.jpg"
            alt="MyLife AI emblem"
            referrerPolicy="no-referrer"
            className="w-8 h-8 rounded-lg object-cover border border-[#00D9FF]/40"
          />
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            MyLife AI
          </span>
        </button>

        <nav className="hidden md:flex items-center gap-6">
          {navItems.map((item) => {
            const active = subScreen === "none" && activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setSubScreen("none");
                }}
                className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                  active
                    ? "text-[#1677FF] dark:text-[#00D9FF] border-[#1677FF] dark:border-[#00D9FF]"
                    : "text-slate-600 dark:text-[#9BAAC4] border-transparent hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={() => {
              setActiveTab("assistant");
              setSubScreen("none");
              if (orbState === "listening") {
                stopVoiceCapture();
              } else {
                startVoiceCapture();
              }
            }}
            className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              orbState === "listening"
                ? "bg-red-600 text-white"
                : "bg-[#1677FF] hover:bg-[#1262D6] text-white"
            }`}
          >
            <Mic className="w-3.5 h-3.5" />
            {orbState === "listening" ? "Listening" : "Speak"}
          </button>
        </div>
      </header>

      {/* Non-intrusive Toast Notification */}
      {bannerToast && (
        <div className="fixed top-20 right-4 z-50 max-w-sm rounded-xl bg-white dark:bg-[#0B1530] border border-[#1677FF]/50 shadow-lg px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-900 dark:text-white">
            <Bell className="w-4 h-4 text-[#00D9FF] shrink-0" />
            <span>{bannerToast}</span>
          </div>
          <button
            type="button"
            onClick={() => setBannerToast(null)}
            className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-10">
        {subScreen === "personality" ? (
          <PersonalityStudioView
            personality={snapshot.personality}
            onSavePersonality={(next) =>
              setSnapshot((prev) => ({ ...prev, personality: next }))
            }
            onTestVoice={(cfg) =>
              speakResponse(
                `Greetings. I am ${cfg.assistantName}, configured in ${cfg.preset} mode and ready to assist.`,
                cfg
              )
            }
            onBack={() => setSubScreen("none")}
          />
        ) : subScreen === "memory" ? (
          <MemoryView
            memories={snapshot.memories}
            memoryMode={snapshot.settings.memoryMode}
            onChangeMemoryMode={(mode) => updateSettings({ memoryMode: mode })}
            onAddMemory={(m) => {
              const now = new Date().toISOString();
              setSnapshot((prev) => ({
                ...prev,
                memories: [{ ...m, id: uid("mem"), createdAt: now, updatedAt: now }, ...prev.memories],
              }));
            }}
            onUpdateMemory={(updated) =>
              setSnapshot((prev) => ({
                ...prev,
                memories: prev.memories.map((m) => (m.id === updated.id ? updated : m)),
              }))
            }
            onDeleteMemory={(id) =>
              setSnapshot((prev) => ({
                ...prev,
                memories: prev.memories.filter((m) => m.id !== id),
              }))
            }
            onBack={() => setSubScreen("none")}
          />
        ) : subScreen === "knowledge" ? (
          <KnowledgeHubView
            docs={snapshot.knowledgeDocs}
            chunks={snapshot.knowledgeChunks}
            aiConfigured={aiConfigured}
            onAddDocument={(docInput) => {
              const id = uid("doc");
              const newChunks = chunkDocumentContent({
                id,
                title: docInput.title,
                category: docInput.category,
                rawContent: docInput.rawContent,
              });
              const doc = {
                id,
                title: docInput.title,
                category: docInput.category,
                fileType: docInput.fileType,
                rawContent: docInput.rawContent,
                sizeBytes: docInput.sizeBytes,
                chunkCount: newChunks.length,
                createdAt: new Date().toISOString(),
              };
              setSnapshot((prev) => ({
                ...prev,
                knowledgeDocs: [doc, ...prev.knowledgeDocs],
                knowledgeChunks: [...newChunks, ...prev.knowledgeChunks],
              }));
              showToast(`Indexed "${docInput.title}" (${newChunks.length} chunks).`);
            }}
            onExtractPdf={(base64Data, mimeType, fileName) =>
              extractDocumentTextViaAI({ base64Data, mimeType, fileName })
            }
            onDeleteDocument={(docId) =>
              setSnapshot((prev) => ({
                ...prev,
                knowledgeDocs: prev.knowledgeDocs.filter((d) => d.id !== docId),
                knowledgeChunks: prev.knowledgeChunks.filter((c) => c.docId !== docId),
              }))
            }
            onAskAboutDoc={(prompt) => {
              setSubScreen("none");
              setActiveTab("assistant");
              handleSendMessage(prompt);
            }}
            onBack={() => setSubScreen("none")}
          />
        ) : subScreen === "fitness" ? (
          <FitnessView
            logs={snapshot.fitnessLogs}
            goal={snapshot.fitnessGoal}
            onAddLog={(log) =>
              setSnapshot((prev) => ({
                ...prev,
                fitnessLogs: [
                  { ...log, id: uid("fit"), createdAt: new Date().toISOString() },
                  ...prev.fitnessLogs,
                ],
              }))
            }
            onDeleteLog={(id) =>
              setSnapshot((prev) => ({
                ...prev,
                fitnessLogs: prev.fitnessLogs.filter((l) => l.id !== id),
              }))
            }
            onUpdateGoal={(goal: FitnessGoal) =>
              setSnapshot((prev) => ({ ...prev, fitnessGoal: goal }))
            }
            onBack={() => setSubScreen("none")}
          />
        ) : subScreen === "expenses" ? (
          <ExpensesView
            transactions={snapshot.transactions}
            budgets={snapshot.budgets}
            onAddTransaction={(tx) =>
              setSnapshot((prev) => ({
                ...prev,
                transactions: [
                  { ...tx, id: uid("tx"), createdAt: new Date().toISOString() },
                  ...prev.transactions,
                ],
              }))
            }
            onDeleteTransaction={(id) =>
              setSnapshot((prev) => ({
                ...prev,
                transactions: prev.transactions.filter((t) => t.id !== id),
              }))
            }
            onUpdateBudget={(category, monthlyLimit) =>
              setSnapshot((prev) => {
                const exists = prev.budgets.some((b) => b.category === category);
                const next = exists
                  ? prev.budgets.map((b) =>
                      b.category === category ? { category, monthlyLimit } : b
                    )
                  : [...prev.budgets, { category, monthlyLimit }];
                return { ...prev, budgets: next };
              })
            }
            onBack={() => setSubScreen("none")}
          />
        ) : subScreen === "study" ? (
          <StudyView
            subjects={snapshot.studySubjects}
            sessions={snapshot.studySessions}
            onAddSubject={(name, targetHours) =>
              setSnapshot((prev) => ({
                ...prev,
                studySubjects: [
                  ...prev.studySubjects,
                  { id: uid("sub"), name, targetHours, accentColor: "#1677FF" },
                ],
              }))
            }
            onAddSession={(ses) =>
              setSnapshot((prev) => ({
                ...prev,
                studySessions: [
                  { ...ses, id: uid("study"), createdAt: new Date().toISOString() },
                  ...prev.studySessions,
                ],
              }))
            }
            onDeleteSession={(id) =>
              setSnapshot((prev) => ({
                ...prev,
                studySessions: prev.studySessions.filter((s) => s.id !== id),
              }))
            }
            onBack={() => setSubScreen("none")}
          />
        ) : subScreen === "settings" ? (
          <SettingsView
            settings={snapshot.settings}
            aiConfigured={aiConfigured}
            micActive={micActive}
            micLevel={audioLevel}
            micError={micError}
            onUpdateSettings={updateSettings}
            onRequestNotifications={handleRequestNotifications}
            onOpenSubScreen={(scr) => setSubScreen(scr)}
            onBack={() => setSubScreen("none")}
          />
        ) : subScreen === "privacy" ? (
          <PrivacyView
            onExportData={handleExportData}
            onWipeAllData={handleWipeAllData}
            onBack={() => setSubScreen("none")}
          />
        ) : activeTab === "home" ? (
          <HomeDashboard
            orbState={orbState}
            audioLevel={audioLevel}
            aiConfigured={aiConfigured}
            personality={snapshot.personality}
            settings={snapshot.settings}
            tasks={snapshot.tasks}
            reminders={snapshot.reminders}
            fitnessLogs={snapshot.fitnessLogs}
            fitnessGoal={snapshot.fitnessGoal}
            transactions={snapshot.transactions}
            studySessions={snapshot.studySessions}
            lifeScore={lifeScore}
            dailyInsights={snapshot.dailyInsights}
            insightsLoading={insightsLoading}
            onRefreshInsights={handleRefreshInsights}
            onOrbTap={() => {
              setActiveTab("assistant");
              startVoiceCapture();
            }}
            onNavigateTab={(tab) => setActiveTab(tab)}
            onOpenSubScreen={(scr) => setSubScreen(scr)}
            onToggleTask={(id) =>
              setSnapshot((prev) => ({
                ...prev,
                tasks: prev.tasks.map((t) =>
                  t.id === id
                    ? {
                        ...t,
                        completed: !t.completed,
                        completedAt: !t.completed ? new Date().toISOString() : undefined,
                      }
                    : t
                ),
              }))
            }
          />
        ) : activeTab === "planner" ? (
          <PlannerModule
            tasks={snapshot.tasks}
            reminders={snapshot.reminders}
            notificationsEnabled={snapshot.settings.notificationsEnabled}
            onRequestNotificationPermission={handleRequestNotifications}
            onAddTask={(t) =>
              setSnapshot((prev) => ({
                ...prev,
                tasks: [
                  { ...t, id: uid("task"), completed: false, createdAt: new Date().toISOString() },
                  ...prev.tasks,
                ],
              }))
            }
            onUpdateTask={(updated) =>
              setSnapshot((prev) => ({
                ...prev,
                tasks: prev.tasks.map((t) => (t.id === updated.id ? updated : t)),
              }))
            }
            onToggleTask={(id) =>
              setSnapshot((prev) => ({
                ...prev,
                tasks: prev.tasks.map((t) =>
                  t.id === id
                    ? {
                        ...t,
                        completed: !t.completed,
                        completedAt: !t.completed ? new Date().toISOString() : undefined,
                      }
                    : t
                ),
              }))
            }
            onDeleteTask={(id) =>
              setSnapshot((prev) => ({
                ...prev,
                tasks: prev.tasks.filter((t) => t.id !== id),
              }))
            }
            onAddReminder={(r) =>
              setSnapshot((prev) => ({
                ...prev,
                reminders: [
                  { ...r, id: uid("rem"), notified: false, createdAt: new Date().toISOString() },
                  ...prev.reminders,
                ],
              }))
            }
            onToggleReminder={(id) =>
              setSnapshot((prev) => ({
                ...prev,
                reminders: prev.reminders.map((r) =>
                  r.id === id ? { ...r, active: !r.active } : r
                ),
              }))
            }
            onDeleteReminder={(id) =>
              setSnapshot((prev) => ({
                ...prev,
                reminders: prev.reminders.filter((r) => r.id !== id),
              }))
            }
          />
        ) : activeTab === "assistant" ? (
          <AssistantView
            orbState={orbState}
            audioLevel={audioLevel}
            interimTranscript={interimTranscript}
            aiConfigured={aiConfigured}
            aiStatusMessage={aiStatusMessage}
            personality={snapshot.personality}
            settings={snapshot.settings}
            messages={snapshot.messages}
            pendingMemories={pendingMemories}
            onSendMessage={handleSendMessage}
            onStartVoiceCapture={startVoiceCapture}
            onStopVoiceCapture={stopVoiceCapture}
            onStopSpeaking={() => {
              voiceRef.current?.stopSpeaking();
              setOrbState("idle");
            }}
            onClearHistory={() => setSnapshot((prev) => ({ ...prev, messages: [] }))}
            onApproveMemory={(prop) => {
              const now = new Date().toISOString();
              setSnapshot((prev) => ({
                ...prev,
                memories: [
                  {
                    id: uid("mem"),
                    category: prop.category,
                    title: prop.title,
                    content: prop.content,
                    source: "approved",
                    createdAt: now,
                    updatedAt: now,
                  },
                  ...prev.memories,
                ],
              }));
              setPendingMemories((prev) => prev.filter((p) => p.id !== prop.id));
              showToast(`Saved memory "${prop.title}".`);
            }}
            onDismissMemory={(id) =>
              setPendingMemories((prev) => prev.filter((p) => p.id !== id))
            }
            onOpenSubScreen={(scr) => setSubScreen(scr)}
          />
        ) : activeTab === "insights" ? (
          <InsightsView
            lifeScore={lifeScore}
            categories={snapshot.settings.lifeScoreCategories}
            dailyInsights={snapshot.dailyInsights}
            insightsLoading={insightsLoading}
            aiConfigured={aiConfigured}
            onToggleCategory={(key: keyof LifeScoreCategories) =>
              updateSettings({
                lifeScoreCategories: {
                  ...snapshot.settings.lifeScoreCategories,
                  [key]: !snapshot.settings.lifeScoreCategories[key],
                },
              })
            }
            onRefreshInsights={handleRefreshInsights}
            onOpenSubScreen={(scr) => setSubScreen(scr)}
          />
        ) : (
          <ProfileView
            settings={snapshot.settings}
            personality={snapshot.personality}
            stats={{
              tasksCount: snapshot.tasks.length,
              memoriesCount: snapshot.memories.length,
              docsCount: snapshot.knowledgeDocs.length,
              sessionsCount: snapshot.studySessions.length,
            }}
            onOpenSubScreen={(scr) => setSubScreen(scr)}
          />
        )}
      </main>

      {/* Offline Status Banner */}
      <OfflineIndicator />

      {/* Mobile 5-Tab Bottom Navigation Bar */}
      <nav
        aria-label="Primary mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 dark:bg-[#0B1530]/95 backdrop-blur-md border-t border-slate-200 dark:border-[#1B2B4B] grid grid-cols-5 items-center"
      >
        {navItems.map((item) => {
          const active = subScreen === "none" && activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                setSubScreen("none");
              }}
              className={`h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                active
                  ? "text-[#1677FF] dark:text-[#00D9FF]"
                  : "text-slate-500 dark:text-[#9BAAC4]"
              }`}
            >
              {item.icon}
              <span className="text-[10px] font-medium tracking-tight">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
