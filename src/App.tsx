import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Bell,
  Download,
  Home,
  LayoutList,
  Mail,
  Mic,
  Moon,
  Search,
  Sparkles,
  Sun,
  TrendingUp,
  User,
  X,
  Zap,
} from "lucide-react";
import type { User as FirebaseUser } from "firebase/auth";
import { AssistantView } from "./components/AssistantView";
import { AutopilotView, isWithinSleepWindow } from "./components/AutopilotView";
import { ACCENT_PALETTES, BrandLogo } from "./components/BrandLogo";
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
import { MessagesHub } from "./components/MessagesHub";
import { PlannerModule } from "./components/PlannerModule";
import {
  PrivacyView,
  ProfileView,
  SettingsView,
} from "./components/ProfileAndSettings";
import { OfflineIndicator, PWAInstallButton } from "./components/PWAInstallButton";
import { WelcomeScreen } from "./components/WelcomeScreen";
import {
  signInWithGoogle,
  signOutAccount,
  subscribeToAuth,
  syncUserProfileToFirestore,
} from "./firebase";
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
  runBackgroundTaskViaAI,
  sendChatToAI,
} from "./services/aiClient";
import { SingleClapDetector } from "./services/clapDetector";
import {
  playActivationChime,
  VoiceAssistantController,
} from "./services/voiceService";
import type {
  AppSettings,
  BackgroundJob,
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
  WhatsAppMessageItem,
} from "./types/mylife";
import { calculateLifeScore, getTodayIso } from "./utils/lifeScore";
import { chunkDocumentContent, retrieveRelevantChunks } from "./utils/rag";

function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

const SCREEN_TITLES: Record<string, string> = {
  home: "MyLife Studio",
  planner: "Smart Planner",
  assistant: "Voice Assistant",
  messages: "Messages Hub",
  autopilot: "Overnight Autopilot",
  insights: "Life Insights",
  profile: "Profile & Modules",
  personality: "Personality Studio",
  memory: "AI Memory",
  knowledge: "Knowledge Hub",
  fitness: "Fitness Tracker",
  expenses: "Expense Tracker",
  study: "Study Tracker",
  settings: "Appearance & Settings",
  privacy: "Privacy & Control",
};

export default function App() {
  const [snapshot, setSnapshot] = useState<MyLifeDataSnapshot>(DEFAULT_SNAPSHOT);
  const [hydrated, setHydrated] = useState(false);

  const [activeTab, setActiveTab] = useState<PrimaryTab>("home");
  const [subScreen, setSubScreen] = useState<SubScreen>("none");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);

  const [orbState, setOrbState] = useState<OrbState>("idle");
  const [audioLevel, setAudioLevel] = useState(0);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [micActive, setMicActive] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);

  const [aiConfigured, setAiConfigured] = useState(false);
  const [aiStatusMessage, setAiStatusMessage] = useState("Checking AI provider...");
  const [insightsLoading, setInsightsLoading] = useState(false);
  const [runningQueue, setRunningQueue] = useState(false);
  const [pendingMemories, setPendingMemories] = useState<PendingMemoryProposal[]>([]);
  const [bannerToast, setBannerToast] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<FirebaseUser | null>(null);

  const voiceRef = useRef<VoiceAssistantController | null>(null);
  const clapRef = useRef<SingleClapDetector | null>(null);
  const runningQueueRef = useRef(false);
  const snapshotRef = useRef<MyLifeDataSnapshot>(snapshot);
  snapshotRef.current = snapshot;

  const showToast = useCallback((msg: string) => {
    setBannerToast(msg);
    setTimeout(() => {
      setBannerToast((curr) => (curr === msg ? null : curr));
    }, 4500);
  }, []);

  const recordUsage = useCallback(
    (delta: {
      aiCalls?: number;
      backgroundTasks?: number;
      messagesTriaged?: number;
      minutesSaved?: number;
    }) => {
      const today = getTodayIso();
      setSnapshot((prev) => {
        const isNewDay = prev.usageMetrics.lastResetDate !== today;
        return {
          ...prev,
          usageMetrics: {
            aiCallsToday:
              (isNewDay ? 0 : prev.usageMetrics.aiCallsToday) + (delta.aiCalls || 0),
            backgroundTasksDone:
              prev.usageMetrics.backgroundTasksDone + (delta.backgroundTasks || 0),
            messagesTriaged:
              prev.usageMetrics.messagesTriaged + (delta.messagesTriaged || 0),
            minutesSavedEstimate:
              prev.usageMetrics.minutesSavedEstimate + (delta.minutesSaved || 0),
            lastResetDate: today,
          },
        };
      });
    },
    []
  );

  // Load persisted data, auth state, and check server AI status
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
    const unsubscribeAuth = subscribeToAuth((user) => {
      if (!mounted) return;
      setAuthUser(user);
      setAuthReady(true);
      if (user) {
        setSnapshot((prev) => ({
          ...prev,
          settings: {
            ...prev.settings,
            hasCompletedOnboarding: true,
            authMode: "google",
            userName:
              user.displayName ||
              prev.settings.userName ||
              user.email?.split("@")[0] ||
              "Explorer",
          },
        }));
      }
    });
    return () => {
      mounted = false;
      unsubscribeAuth();
    };
  }, []);

  // Persist snapshot updates after hydration
  useEffect(() => {
    if (!hydrated) return;
    saveSnapshot(snapshot);
  }, [snapshot, hydrated]);

  // Sync Dark / Light mode class + Accent Palette CSS variables on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (snapshot.settings.theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    const palette =
      ACCENT_PALETTES[snapshot.settings.accentPalette] || ACCENT_PALETTES["neon-duo"];
    root.style.setProperty("--accent-primary", palette.primary);
    root.style.setProperty("--accent-secondary", palette.secondary);
    root.style.setProperty("--accent-tertiary", palette.tertiary);
    root.style.setProperty("--glow-left", palette.glowLeft);
    root.style.setProperty("--glow-right", palette.glowRight);
  }, [snapshot.settings.theme, snapshot.settings.accentPalette]);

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
    const tabs: PrimaryTab[] = [
      "home",
      "planner",
      "assistant",
      "messages",
      "autopilot",
      "insights",
      "profile",
    ];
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

  // Run queued overnight / background AI tasks sequentially
  const handleRunBackgroundJobs = useCallback(
    async (onlyJobId?: string) => {
      if (runningQueueRef.current || !aiConfigured) return;
      const snap = snapshotRef.current;
      if (snap.settings.aiProvider === "offline-demo") {
        showToast("Switch AI provider to Gemini to run background tasks.");
        return;
      }

      const targets = snap.backgroundJobs.filter((j) =>
        onlyJobId ? j.id === onlyJobId : j.status === "queued"
      );
      if (targets.length === 0) return;

      runningQueueRef.current = true;
      setRunningQueue(true);

      for (const job of targets) {
        setSnapshot((prev) => ({
          ...prev,
          backgroundJobs: prev.backgroundJobs.map((b) =>
            b.id === job.id ? { ...b, status: "running" } : b
          ),
        }));

        try {
          const result = await runBackgroundTaskViaAI({
            providerId: snap.settings.aiProvider,
            title: job.title,
            prompt: job.prompt,
            category: job.category,
            personality: snap.personality,
            model: snap.settings.aiModel,
            memories: snap.memories.map((m) => ({
              category: m.category,
              title: m.title,
              content: m.content,
            })),
            contextSummary: buildContextSummary(snap),
          });

          setSnapshot((prev) => ({
            ...prev,
            backgroundJobs: prev.backgroundJobs.map((b) =>
              b.id === job.id
                ? {
                    ...b,
                    status: "completed",
                    completedAt: new Date().toISOString(),
                    output: result.output,
                    error: undefined,
                    reviewed: false,
                  }
                : b
            ),
          }));
          recordUsage({ aiCalls: 1, backgroundTasks: 1, minutesSaved: 15 });
          showToast(`Background AI finished: ${job.title}`);
        } catch (err) {
          const msg = err instanceof Error ? err.message : "Failed to complete job.";
          setSnapshot((prev) => ({
            ...prev,
            backgroundJobs: prev.backgroundJobs.map((b) =>
              b.id === job.id ? { ...b, status: "failed", error: msg } : b
            ),
          }));
        }
      }

      runningQueueRef.current = false;
      setRunningQueue(false);
    },
    [aiConfigured, buildContextSummary, recordUsage, showToast]
  );

  // Overnight sleep-window background scheduler
  useEffect(() => {
    if (!hydrated || !aiConfigured) return;
    const checkSleepQueue = () => {
      const snap = snapshotRef.current;
      if (!snap.settings.overnightAutoRun) return;
      if (runningQueueRef.current) return;
      const hasQueued = snap.backgroundJobs.some((j) => j.status === "queued");
      if (!hasQueued) return;
      if (isWithinSleepWindow(snap.settings.sleepWindowStart, snap.settings.sleepWindowEnd)) {
        void handleRunBackgroundJobs();
      }
    };
    const timer = setInterval(checkSleepQueue, 45000);
    return () => clearInterval(timer);
  }, [hydrated, aiConfigured, handleRunBackgroundJobs]);

  const speakResponse = useCallback(
    async (text: string, personality: PersonalityConfig, forceSpeak = false) => {
      if ((!forceSpeak && !snapshotRef.current.settings.voiceOutputEnabled) || !voiceRef.current) return;
      await voiceRef.current.speakText({
        text,
        voiceName: personality.voiceName,
        style: personality.tone,
        language: personality.language,
        useCloudTts: aiConfigured && snapshotRef.current.settings.aiProvider === "gemini",
        onStart: () => setOrbState("speaking"),
        onEnd: () => setOrbState("idle"),
      });
    },
    [aiConfigured]
  );

  const tryLocalNavigationOrOfflineReply = useCallback(
    (text: string): { reply: string; handled: boolean } => {
      const lower = text.toLowerCase().trim();
      if (lower.includes("open") || lower.includes("show")) {
        if (lower.includes("planner") || lower.includes("task")) {
          navigateTarget("planner");
          return { reply: "Certainly. Opening your Smart Planner.", handled: true };
        }
        if (lower.includes("message") || lower.includes("gmail") || lower.includes("whatsapp")) {
          navigateTarget("messages");
          return { reply: "Opening your Messages Hub.", handled: true };
        }
        if (lower.includes("autopilot") || lower.includes("sleep") || lower.includes("background")) {
          navigateTarget("autopilot");
          return { reply: "Opening Overnight Autopilot.", handled: true };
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

      if (snap.settings.aiProvider === "offline-demo" || !aiConfigured) {
        const local = tryLocalNavigationOrOfflineReply(trimmed);
        const replyText = local.handled
          ? local.reply
          : snap.settings.aiProvider === "offline-demo"
          ? "Offline Local Mode is active. Switch to Gemini in Settings for live reasoning and background automation."
          : `Gemini AI is currently unconfigured (${aiStatusMessage}).`;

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

      voiceRef.current?.unlockAudioPlayback();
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
        recordUsage({ aiCalls: 1, minutesSaved: 2 });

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
        const local = tryLocalNavigationOrOfflineReply(trimmed);
        if (local.handled) {
          const assistantMsg: ChatMessage = {
            id: uid("msg"),
            role: "assistant",
            content: local.reply,
            timestamp: new Date().toISOString(),
          };
          setSnapshot((prev) => ({
            ...prev,
            messages: [...prev.messages, assistantMsg],
          }));
          setOrbState("idle");
          await speakResponse(local.reply, snap.personality);
          return;
        }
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
      recordUsage,
      speakResponse,
      tryLocalNavigationOrOfflineReply,
    ]
  );

  const startVoiceCapture = useCallback(() => {
    if (!voiceRef.current) return;
    voiceRef.current.unlockAudioPlayback();
    setMicError(null);
    setInterimTranscript("");
    setOrbState("listening");
    const ok = voiceRef.current.startCommandCapture({
      language: snapshotRef.current.personality.language,
      onInterim: (text) => setInterimTranscript(text),
      onFinal: (finalText) => {
        setInterimTranscript("");
        setOrbState("idle");
        void handleSendMessage(finalText);
      },
      onError: (msg) => {
        setMicError(msg);
        setInterimTranscript("");
        setOrbState("error");
        showToast(msg);
        setTimeout(() => setOrbState("idle"), 2200);
      },
      onEnd: () => {
        setOrbState((curr) => (curr === "listening" ? "idle" : curr));
      },
    });
    if (!ok) {
      setOrbState("error");
      setTimeout(() => setOrbState("idle"), 2200);
    }
  }, [handleSendMessage, showToast]);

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

  // Live top-bar search across tasks, memories, docs, background deliverables, and WhatsApp items
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: { label: string; kind: string; targetTab?: PrimaryTab; targetSub?: SubScreen }[] = [];

    for (const t of snapshot.tasks) {
      if (t.title.toLowerCase().includes(q) || t.notes.toLowerCase().includes(q)) {
        results.push({ label: t.title, kind: "Task", targetTab: "planner" });
      }
    }
    for (const m of snapshot.memories) {
      if (m.title.toLowerCase().includes(q) || m.content.toLowerCase().includes(q)) {
        results.push({ label: m.title, kind: "Memory", targetSub: "memory" });
      }
    }
    for (const d of snapshot.knowledgeDocs) {
      if (d.title.toLowerCase().includes(q)) {
        results.push({ label: d.title, kind: "Document", targetSub: "knowledge" });
      }
    }
    for (const b of snapshot.backgroundJobs) {
      if (b.title.toLowerCase().includes(q)) {
        results.push({ label: b.title, kind: "Autopilot", targetTab: "autopilot" });
      }
    }
    for (const w of snapshot.whatsappInbox) {
      if (w.sender.toLowerCase().includes(q) || w.message.toLowerCase().includes(q)) {
        results.push({ label: `${w.sender}: ${w.message.slice(0, 32)}`, kind: "WhatsApp", targetTab: "messages" });
      }
    }
    return results.slice(0, 6);
  }, [searchQuery, snapshot]);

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
      recordUsage({ aiCalls: 1, minutesSaved: 3 });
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

  const handleGoogleSignIn = useCallback(async () => {
    const user = await signInWithGoogle();
    const synced = await syncUserProfileToFirestore(user, snapshotRef.current.settings.theme);
    setSnapshot((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        hasCompletedOnboarding: true,
        authMode: "google",
        userName: synced.displayName || user.displayName || prev.settings.userName,
      },
    }));
    showToast(`Signed in as ${user.displayName || user.email || "Google User"}`);
  }, [showToast]);

  const handleContinueGuest = useCallback((name: string) => {
    setSnapshot((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        hasCompletedOnboarding: true,
        authMode: "guest",
        userName: name.trim() || "Explorer",
      },
    }));
  }, []);

  const handleSignOutOrSwitch = useCallback(async () => {
    if (authUser) {
      await signOutAccount();
    }
    setSnapshot((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        hasCompletedOnboarding: false,
        authMode: "guest",
      },
    }));
    setSubScreen("none");
    setActiveTab("home");
  }, [authUser]);

  const pendingMessagesCount = snapshot.whatsappInbox.filter((w) => w.status === "pending").length;
  const queuedAutopilotCount = snapshot.backgroundJobs.filter(
    (j) => j.status === "queued" || (j.status === "completed" && !j.reviewed)
  ).length;

  const sidebarItems: {
    id: PrimaryTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }[] = [
    { id: "home", label: "Home", icon: <Home className="w-4 h-4" /> },
    { id: "planner", label: "Planner", icon: <LayoutList className="w-4 h-4" /> },
    { id: "assistant", label: "Assistant", icon: <Sparkles className="w-4 h-4" /> },
    {
      id: "messages",
      label: "Messages",
      icon: <Mail className="w-4 h-4" />,
      badge: pendingMessagesCount > 0 ? pendingMessagesCount : undefined,
    },
    {
      id: "autopilot",
      label: "Autopilot",
      icon: <Moon className="w-4 h-4" />,
      badge: queuedAutopilotCount > 0 ? queuedAutopilotCount : undefined,
    },
    { id: "insights", label: "Insights", icon: <TrendingUp className="w-4 h-4" /> },
    { id: "profile", label: "Settings & Hub", icon: <User className="w-4 h-4" /> },
  ];

  const mobileNavItems: { id: PrimaryTab; label: string; icon: React.ReactNode }[] = [
    { id: "home", label: "Home", icon: <Home className="w-5 h-5" /> },
    { id: "planner", label: "Planner", icon: <LayoutList className="w-5 h-5" /> },
    { id: "assistant", label: "AI", icon: <Sparkles className="w-5 h-5" /> },
    { id: "messages", label: "Messages", icon: <Mail className="w-5 h-5" /> },
    { id: "profile", label: "More", icon: <User className="w-5 h-5" /> },
  ];

  if (!hydrated || !authReady) {
    return (
      <div className="min-h-screen app-glass-canvas flex items-center justify-center p-6">
        <div className="glass-card px-6 py-5 flex items-center gap-3">
          <BrandLogo
            size={34}
            design={snapshot.settings.iconDesign}
            palette={snapshot.settings.accentPalette}
          />
          <span className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Loading MyLife AI...
          </span>
        </div>
      </div>
    );
  }

  if (!snapshot.settings.hasCompletedOnboarding) {
    return (
      <WelcomeScreen
        initialName={snapshot.settings.userName}
        theme={snapshot.settings.theme}
        iconDesign={snapshot.settings.iconDesign}
        accentPalette={snapshot.settings.accentPalette}
        onToggleTheme={(theme) => updateSettings({ theme })}
        onGoogleSignIn={handleGoogleSignIn}
        onContinueGuest={handleContinueGuest}
      />
    );
  }

  const currentScreenTitle =
    subScreen !== "none"
      ? SCREEN_TITLES[subScreen] || "MyLife Studio"
      : SCREEN_TITLES[activeTab] || "MyLife Studio";

  return (
    <div className="min-h-screen app-glass-canvas text-slate-900 dark:text-white md:p-4 lg:p-6 flex justify-center">
      {/* Studio Rounded Container Shell matching screenshot */}
      <div className="w-full max-w-[1380px] studio-shell md:rounded-[28px] overflow-hidden flex min-h-screen md:min-h-[calc(100vh-3rem)]">
        {/* Desktop Left Sidebar Rail */}
        <aside className="hidden md:flex w-[232px] shrink-0 studio-sidebar flex-col justify-between p-5">
          <div className="space-y-7">
            <button
              type="button"
              onClick={() => {
                setActiveTab("home");
                setSubScreen("none");
              }}
              className="flex items-center gap-3 text-left cursor-pointer"
            >
              <BrandLogo
                size={38}
                design={snapshot.settings.iconDesign}
                palette={snapshot.settings.accentPalette}
              />
              <div>
                <p className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-white">
                  MyLife AI
                </p>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-[#9BAAC4]">
                  {snapshot.settings.planTier === "pro" ? "Pro Studio" : "Standard"}
                </p>
              </div>
            </button>

            <nav aria-label="Studio navigation" className="space-y-1.5">
              {sidebarItems.map((item) => {
                const active = subScreen === "none" && activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setSubScreen("none");
                    }}
                    className={`w-full min-h-[40px] px-3.5 rounded-2xl text-xs font-medium flex items-center justify-between gap-2 transition-all cursor-pointer ${
                      active
                        ? "bg-white/85 dark:bg-white/18 text-slate-900 dark:text-white border border-white/80 dark:border-white/25 backdrop-blur-md shadow-sm font-semibold"
                        : "text-slate-600 dark:text-[#9BAAC4] hover:text-slate-900 dark:hover:text-white hover:bg-white/30 dark:hover:bg-white/8"
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5 truncate">
                      {item.icon}
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badge !== undefined && (
                      <span
                        style={{ backgroundColor: "var(--accent-secondary)" }}
                        className="min-w-[18px] h-[18px] px-1.5 rounded-full text-[10px] font-bold text-white inline-flex items-center justify-center"
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Bottom User Card */}
          <button
            type="button"
            onClick={() => {
              setActiveTab("profile");
              setSubScreen("none");
            }}
            className="pt-4 border-t border-slate-200/70 dark:border-white/10 flex flex-col items-center gap-2 text-center cursor-pointer group"
          >
            {authUser?.photoURL ? (
              <img
                src={authUser.photoURL}
                alt="Profile avatar"
                referrerPolicy="no-referrer"
                className="w-11 h-11 rounded-full object-cover border border-white/30"
              />
            ) : (
              <div
                style={{
                  background: "linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))",
                }}
                className="w-11 h-11 rounded-full flex items-center justify-center text-sm font-bold text-slate-950 shadow-sm"
              >
                {(snapshot.settings.userName || "E").slice(0, 1).toUpperCase()}
              </div>
            )}
            <span className="text-xs font-medium text-slate-700 dark:text-slate-200 group-hover:underline truncate max-w-full">
              {snapshot.settings.userName || "Explorer"}
            </span>
          </button>
        </aside>

        {/* Main Right Workspace Column */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top Header Bar: Title + Live Search + Speak/Export/Theme Switch */}
          <header className="sticky top-0 z-30 h-16 px-4 sm:px-7 glass-bar border-b flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="md:hidden">
                <BrandLogo
                  size={30}
                  design={snapshot.settings.iconDesign}
                  palette={snapshot.settings.accentPalette}
                />
              </span>
              <h1 className="font-display text-base sm:text-lg font-semibold text-slate-900 dark:text-white truncate">
                {currentScreenTitle}
              </h1>
            </div>

            {/* Working Search Bar */}
            <div className="relative flex-1 max-w-xs hidden sm:block">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tasks, memories, WhatsApp..."
                className="w-full min-h-[36px] pl-9 pr-3 rounded-xl glass-subcard text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
              />
              {searchFocused && searchQuery.trim() && (
                <div className="absolute left-0 right-0 top-11 z-40 glass-card p-2 space-y-1 shadow-xl">
                  {searchResults.length === 0 ? (
                    <p className="px-3 py-2 text-xs text-slate-400">
                      No matching items found.
                    </p>
                  ) : (
                    searchResults.map((res, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onMouseDown={() => {
                          if (res.targetSub) {
                            setSubScreen(res.targetSub);
                          } else if (res.targetTab) {
                            setActiveTab(res.targetTab);
                            setSubScreen("none");
                          }
                          setSearchQuery("");
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-between gap-2 text-xs cursor-pointer"
                      >
                        <span className="truncate text-slate-900 dark:text-white">
                          {res.label}
                        </span>
                        <span className="text-[10px] font-semibold text-slate-400 shrink-0">
                          {res.kind}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Right Controls: Install, Autopilot Quick Shortcut (mobile), Speak, Export, Theme Pill */}
            <div className="flex items-center gap-2 shrink-0">
              <PWAInstallButton compact />

              <button
                type="button"
                onClick={() => {
                  setActiveTab("autopilot");
                  setSubScreen("none");
                }}
                aria-label="Overnight Autopilot"
                className="md:hidden min-h-[36px] min-w-[36px] rounded-full glass-subcard flex items-center justify-center text-slate-600 dark:text-slate-200 cursor-pointer"
              >
                <Zap className="w-4 h-4" />
              </button>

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
                style={
                  orbState === "listening"
                    ? undefined
                    : { backgroundColor: "var(--accent-primary)", color: "#0F172A" }
                }
                className={`min-h-[36px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  orbState === "listening" ? "bg-rose-600 text-white" : ""
                }`}
              >
                <Mic className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">
                  {orbState === "listening" ? "Listening" : "Speak"}
                </span>
              </button>

              <button
                type="button"
                onClick={handleExportData}
                aria-label="Export backup JSON"
                title="Export JSON backup"
                className="min-h-[36px] min-w-[36px] rounded-xl glass-subcard hidden sm:flex items-center justify-center text-slate-600 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <Download className="w-4 h-4" />
              </button>

              {/* Signature Light/Dark Pill Toggle matching screenshot */}
              <button
                type="button"
                aria-label="Toggle dark or light theme"
                onClick={() =>
                  updateSettings({
                    theme: snapshot.settings.theme === "dark" ? "light" : "dark",
                  })
                }
                className="w-12 h-7 rounded-full p-1 bg-slate-200 dark:bg-white/90 flex items-center transition-all cursor-pointer"
              >
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center transition-transform ${
                    snapshot.settings.theme === "dark"
                      ? "translate-x-5 bg-[#16202C] text-white"
                      : "translate-x-0 bg-white text-slate-900 shadow-sm"
                  }`}
                >
                  {snapshot.settings.theme === "dark" ? (
                    <Moon className="w-3 h-3" />
                  ) : (
                    <Sun className="w-3 h-3" />
                  )}
                </span>
              </button>
            </div>
          </header>

          {/* Non-intrusive Toast Notification */}
          {bannerToast && (
            <div className="fixed top-20 right-5 z-50 max-w-sm glass-card px-4 py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-900 dark:text-white">
                <Bell className="w-4 h-4 text-[#4DE6C8] shrink-0" />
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

          {/* Main Active Module Content */}
          <main className="flex-1 p-4 sm:p-6 lg:p-7 pb-24 md:pb-8">
            {subScreen === "personality" ? (
              <PersonalityStudioView
                personality={snapshot.personality}
                onSavePersonality={(next) =>
                  setSnapshot((prev) => ({ ...prev, personality: next }))
                }
                onTestVoice={(cfg) =>
                  speakResponse(
                    `Greetings. I am ${cfg.assistantName}, configured in ${cfg.preset} mode and ready to assist.`,
                    cfg,
                    true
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
                    memories: [
                      { ...m, id: uid("mem"), createdAt: now, updatedAt: now },
                      ...prev.memories,
                    ],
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
                usageMetrics={snapshot.usageMetrics}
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
                backgroundJobs={snapshot.backgroundJobs}
                whatsappInbox={snapshot.whatsappInbox}
                usageMetrics={snapshot.usageMetrics}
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
                micError={micError}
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
            ) : activeTab === "messages" ? (
              <MessagesHub
                settings={snapshot.settings}
                personality={snapshot.personality}
                aiConfigured={aiConfigured}
                whatsappInbox={snapshot.whatsappInbox}
                onAddWhatsAppMessage={(item) => {
                  const entry: WhatsAppMessageItem = {
                    ...item,
                    id: uid("wa"),
                    receivedAt: new Date().toISOString(),
                    status: "pending",
                  };
                  setSnapshot((prev) => ({
                    ...prev,
                    whatsappInbox: [entry, ...prev.whatsappInbox],
                  }));
                }}
                onUpdateWhatsAppMessage={(updated) =>
                  setSnapshot((prev) => ({
                    ...prev,
                    whatsappInbox: prev.whatsappInbox.map((w) =>
                      w.id === updated.id ? updated : w
                    ),
                  }))
                }
                onDeleteWhatsAppMessage={(id) =>
                  setSnapshot((prev) => ({
                    ...prev,
                    whatsappInbox: prev.whatsappInbox.filter((w) => w.id !== id),
                  }))
                }
                onRecordTriageUsage={(mins = 4) =>
                  recordUsage({ aiCalls: 1, messagesTriaged: 1, minutesSaved: mins })
                }
                onNotify={showToast}
              />
            ) : activeTab === "autopilot" ? (
              <AutopilotView
                settings={snapshot.settings}
                usageMetrics={snapshot.usageMetrics}
                backgroundJobs={snapshot.backgroundJobs}
                pendingPlannerTasks={snapshot.tasks.filter((t) => !t.completed)}
                runningQueue={runningQueue}
                aiConfigured={aiConfigured}
                onUpdateSettings={updateSettings}
                onAddBackgroundJob={(jobInput) => {
                  const newJob: BackgroundJob = {
                    id: uid("bg"),
                    ...jobInput,
                    status: "queued",
                    createdAt: new Date().toISOString(),
                  };
                  setSnapshot((prev) => ({
                    ...prev,
                    backgroundJobs: [newJob, ...prev.backgroundJobs],
                  }));
                  if (jobInput.runMode === "immediate") {
                    void handleRunBackgroundJobs(newJob.id);
                  }
                }}
                onDeleteBackgroundJob={(id) =>
                  setSnapshot((prev) => ({
                    ...prev,
                    backgroundJobs: prev.backgroundJobs.filter((b) => b.id !== id),
                  }))
                }
                onMarkReviewed={(id) =>
                  setSnapshot((prev) => ({
                    ...prev,
                    backgroundJobs: prev.backgroundJobs.map((b) =>
                      b.id === id ? { ...b, reviewed: true } : b
                    ),
                  }))
                }
                onRunQueueNow={handleRunBackgroundJobs}
                onSaveResultToMemory={(title, content) => {
                  const now = new Date().toISOString();
                  setSnapshot((prev) => ({
                    ...prev,
                    memories: [
                      {
                        id: uid("mem"),
                        category: "activity",
                        title,
                        content,
                        source: "approved",
                        createdAt: now,
                        updatedAt: now,
                      },
                      ...prev.memories,
                    ],
                  }));
                  showToast(`Saved briefing "${title}" to AI Memory.`);
                }}
                onNotify={showToast}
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
                googleUser={
                  authUser
                    ? {
                        displayName: authUser.displayName,
                        email: authUser.email,
                        photoURL: authUser.photoURL,
                      }
                    : null
                }
                stats={{
                  tasksCount: snapshot.tasks.length,
                  memoriesCount: snapshot.memories.length,
                  docsCount: snapshot.knowledgeDocs.length,
                  sessionsCount: snapshot.studySessions.length,
                }}
                onGoogleSignIn={handleGoogleSignIn}
                onSignOut={handleSignOutOrSwitch}
                onNavigateTab={(tab) => {
                  setActiveTab(tab);
                  setSubScreen("none");
                }}
                onOpenSubScreen={(scr) => setSubScreen(scr)}
              />
            )}
          </main>
        </div>
      </div>

      {/* Offline Status Banner */}
      <OfflineIndicator />

      {/* Floating iOS Glass Capsule 5-Tab Bottom Navigation */}
      <nav
        aria-label="Primary mobile navigation"
        className="md:hidden fixed bottom-2.5 left-3 right-3 z-40 h-16 glass-bar border rounded-[28px] shadow-2xl grid grid-cols-5 items-center px-2"
      >
        {mobileNavItems.map((item) => {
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
                  ? "text-slate-900 dark:text-white font-semibold"
                  : "text-slate-500 dark:text-[#9BAAC4]"
              }`}
            >
              <span
                className={`px-3 py-1 rounded-full transition-all ${
                  active
                    ? "bg-white/90 dark:bg-white/20 text-slate-900 dark:text-white border border-white/40 shadow-sm backdrop-blur-md"
                    : ""
                }`}
              >
                {item.icon}
              </span>
              <span className="text-[10px] tracking-tight">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
