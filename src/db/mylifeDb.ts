import type {
  AppSettings,
  BackgroundJob,
  BudgetRule,
  ChatMessage,
  FitnessGoal,
  FitnessLog,
  KnowledgeChunk,
  KnowledgeDocument,
  MemoryEntry,
  PersonalityConfig,
  ReminderItem,
  StudySession,
  StudySubject,
  TaskItem,
  Transaction,
  UsageMetrics,
  WhatsAppMessageItem,
} from "../types/mylife";

export interface MyLifeDataSnapshot {
  tasks: TaskItem[];
  reminders: ReminderItem[];
  fitnessLogs: FitnessLog[];
  fitnessGoal: FitnessGoal;
  transactions: Transaction[];
  budgets: BudgetRule[];
  studySubjects: StudySubject[];
  studySessions: StudySession[];
  memories: MemoryEntry[];
  knowledgeDocs: KnowledgeDocument[];
  knowledgeChunks: KnowledgeChunk[];
  messages: ChatMessage[];
  backgroundJobs: BackgroundJob[];
  whatsappInbox: WhatsAppMessageItem[];
  usageMetrics: UsageMetrics;
  personality: PersonalityConfig;
  settings: AppSettings;
  dailyInsights: {
    generatedAt: string;
    items: string[];
  } | null;
}

export const DEFAULT_PERSONALITY: PersonalityConfig = {
  assistantName: "MyLife AI",
  preset: "jarvis",
  tone: "Calm, intelligent, politely direct, and proactive",
  responseLength: "balanced",
  language: "English",
  formality: 72,
  humorLevel: 25,
  voiceName: "Charon",
  customPrompt: "",
};

export const DEFAULT_SETTINGS: AppSettings = {
  userName: "Explorer",
  hasCompletedOnboarding: false,
  authMode: "guest",
  theme: "dark",
  accentPalette: "neon-duo",
  iconDesign: "orbit",
  planTier: "pro",
  overnightAutoRun: true,
  sleepWindowStart: "23:00",
  sleepWindowEnd: "07:00",
  aiProvider: "gemini",
  aiModel: "gemini-4-hydrogen",
  wakeWordEnabled: false,
  wakePhrase: "Hey MyLife",
  clapEnabled: false,
  clapSensitivity: 62,
  clapCooldownMs: 2500,
  alwaysReadyMode: false,
  voiceOutputEnabled: true,
  memoryMode: "ask",
  notificationsEnabled: false,
  lifeScoreCategories: {
    productivity: true,
    learning: true,
    activity: true,
    goals: true,
    finance: true,
  },
};

export const DEFAULT_USAGE_METRICS: UsageMetrics = {
  aiCallsToday: 0,
  backgroundTasksDone: 0,
  messagesTriaged: 0,
  minutesSavedEstimate: 0,
  lastResetDate: new Date().toISOString().slice(0, 10),
};

export const DEFAULT_SNAPSHOT: MyLifeDataSnapshot = {
  tasks: [],
  reminders: [],
  fitnessLogs: [],
  fitnessGoal: { dailySteps: 8000, weeklyActiveMinutes: 150 },
  transactions: [],
  budgets: [
    { category: "Food", monthlyLimit: 500 },
    { category: "Transport", monthlyLimit: 200 },
    { category: "Study", monthlyLimit: 150 },
  ],
  studySubjects: [],
  studySessions: [],
  memories: [],
  knowledgeDocs: [],
  knowledgeChunks: [],
  messages: [],
  backgroundJobs: [],
  whatsappInbox: [],
  usageMetrics: DEFAULT_USAGE_METRICS,
  personality: DEFAULT_PERSONALITY,
  settings: DEFAULT_SETTINGS,
  dailyInsights: null,
};

const DB_NAME = "mylife_ai_db";
const DB_VERSION = 1;
const STORE_NAME = "snapshot";
const SNAPSHOT_KEY = "root_state";
const LS_FALLBACK_KEY = "mylife_ai_snapshot_v1";

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error("Failed to open IndexedDB"));
  });
}

function mergeWithDefaults(raw: Partial<MyLifeDataSnapshot> | null | undefined): MyLifeDataSnapshot {
  if (!raw || typeof raw !== "object") {
    return structuredClone(DEFAULT_SNAPSHOT);
  }
  return {
    tasks: Array.isArray(raw.tasks) ? raw.tasks : [],
    reminders: Array.isArray(raw.reminders) ? raw.reminders : [],
    fitnessLogs: Array.isArray(raw.fitnessLogs) ? raw.fitnessLogs : [],
    fitnessGoal: raw.fitnessGoal ? { ...DEFAULT_SNAPSHOT.fitnessGoal, ...raw.fitnessGoal } : { ...DEFAULT_SNAPSHOT.fitnessGoal },
    transactions: Array.isArray(raw.transactions) ? raw.transactions : [],
    budgets: Array.isArray(raw.budgets) ? raw.budgets : [...DEFAULT_SNAPSHOT.budgets],
    studySubjects: Array.isArray(raw.studySubjects) ? raw.studySubjects : [],
    studySessions: Array.isArray(raw.studySessions) ? raw.studySessions : [],
    memories: Array.isArray(raw.memories) ? raw.memories : [],
    knowledgeDocs: Array.isArray(raw.knowledgeDocs) ? raw.knowledgeDocs : [],
    knowledgeChunks: Array.isArray(raw.knowledgeChunks) ? raw.knowledgeChunks : [],
    messages: Array.isArray(raw.messages) ? raw.messages : [],
    backgroundJobs: Array.isArray(raw.backgroundJobs) ? raw.backgroundJobs : [],
    whatsappInbox: Array.isArray(raw.whatsappInbox) ? raw.whatsappInbox : [],
    usageMetrics: raw.usageMetrics
      ? { ...DEFAULT_USAGE_METRICS, ...raw.usageMetrics }
      : { ...DEFAULT_USAGE_METRICS },
    personality: raw.personality ? { ...DEFAULT_PERSONALITY, ...raw.personality } : { ...DEFAULT_PERSONALITY },
    settings: raw.settings
      ? {
          ...DEFAULT_SETTINGS,
          ...raw.settings,
          lifeScoreCategories: {
            ...DEFAULT_SETTINGS.lifeScoreCategories,
            ...(raw.settings.lifeScoreCategories || {}),
          },
        }
      : { ...DEFAULT_SETTINGS },
    dailyInsights: raw.dailyInsights || null,
  };
}

export async function loadSnapshot(): Promise<MyLifeDataSnapshot> {
  try {
    const db = await openDatabase();
    return await new Promise<MyLifeDataSnapshot>((resolve) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(SNAPSHOT_KEY);
      req.onsuccess = () => {
        if (req.result) {
          resolve(mergeWithDefaults(req.result as Partial<MyLifeDataSnapshot>));
          return;
        }
        // Check localStorage fallback if IndexedDB was empty
        try {
          const ls = localStorage.getItem(LS_FALLBACK_KEY);
          resolve(ls ? mergeWithDefaults(JSON.parse(ls)) : structuredClone(DEFAULT_SNAPSHOT));
        } catch {
          resolve(structuredClone(DEFAULT_SNAPSHOT));
        }
      };
      req.onerror = () => resolve(structuredClone(DEFAULT_SNAPSHOT));
    });
  } catch {
    try {
      const ls = localStorage.getItem(LS_FALLBACK_KEY);
      return ls ? mergeWithDefaults(JSON.parse(ls)) : structuredClone(DEFAULT_SNAPSHOT);
    } catch {
      return structuredClone(DEFAULT_SNAPSHOT);
    }
  }
}

export async function saveSnapshot(snapshot: MyLifeDataSnapshot): Promise<void> {
  try {
    localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore quota errors on secondary fallback
  }
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(snapshot, SNAPSHOT_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Fallback already written to localStorage
  }
}

export async function clearAllStoredData(): Promise<MyLifeDataSnapshot> {
  const clean = structuredClone(DEFAULT_SNAPSHOT);
  await saveSnapshot(clean);
  return clean;
}

export function exportSnapshotAsJson(snapshot: MyLifeDataSnapshot): string {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      application: "MyLife AI",
      data: snapshot,
    },
    null,
    2
  );
}
