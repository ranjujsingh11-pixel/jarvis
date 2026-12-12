export type OrbState = 'idle' | 'listening' | 'processing' | 'speaking' | 'error';

export type PrimaryTab =
  | 'home'
  | 'planner'
  | 'assistant'
  | 'messages'
  | 'autopilot'
  | 'insights'
  | 'profile';

export type SubScreen =
  | 'none'
  | 'personality'
  | 'memory'
  | 'knowledge'
  | 'fitness'
  | 'expenses'
  | 'study'
  | 'settings'
  | 'privacy';

export type PersonalityPreset =
  | 'jarvis'
  | 'friendly'
  | 'professional'
  | 'teacher'
  | 'funny'
  | 'motivational'
  | 'custom';

export type VoiceChoice = 'Charon' | 'Fenrir' | 'Kore' | 'Puck' | 'Zephyr';

export interface PersonalityConfig {
  assistantName: string;
  preset: PersonalityPreset;
  tone: string;
  responseLength: 'concise' | 'balanced' | 'detailed';
  language: string;
  formality: number; // 0-100
  humorLevel: number; // 0-100
  voiceName: VoiceChoice;
  customPrompt: string;
}

export type MemoryCategory = 'personal' | 'activity' | 'learning' | 'conversation';

export interface MemoryEntry {
  id: string;
  category: MemoryCategory;
  title: string;
  content: string;
  source: 'auto' | 'manual' | 'approved';
  createdAt: string;
  updatedAt: string;
}

export interface KnowledgeDocument {
  id: string;
  title: string;
  category: string;
  fileType: 'pdf' | 'text' | 'note';
  rawContent: string;
  sizeBytes: number;
  chunkCount: number;
  createdAt: string;
}

export interface KnowledgeChunk {
  id: string;
  docId: string;
  docTitle: string;
  category: string;
  content: string;
  index: number;
}

export interface TaskItem {
  id: string;
  title: string;
  notes: string;
  priority: 'low' | 'medium' | 'high';
  dueDate: string; // YYYY-MM-DD
  dueTime: string; // HH:mm
  completed: boolean;
  completedAt?: string;
  createdAt: string;
}

export interface ReminderItem {
  id: string;
  title: string;
  scheduledAt: string; // ISO datetime-local string
  recurring: 'none' | 'daily' | 'weekly';
  active: boolean;
  notified: boolean;
  createdAt: string;
}

export interface FitnessLog {
  id: string;
  date: string; // YYYY-MM-DD
  steps: number;
  activityType: string;
  durationMinutes: number;
  calories: number;
  notes: string;
  createdAt: string;
}

export interface FitnessGoal {
  dailySteps: number;
  weeklyActiveMinutes: number;
}

export interface Transaction {
  id: string;
  type: 'expense' | 'income';
  amount: number;
  category: string;
  description: string;
  date: string; // YYYY-MM-DD
  createdAt: string;
}

export interface BudgetRule {
  category: string;
  monthlyLimit: number;
}

export interface StudySubject {
  id: string;
  name: string;
  targetHours: number;
  accentColor: string;
}

export interface StudySession {
  id: string;
  subjectId: string;
  subjectName: string;
  durationMinutes: number;
  topic: string;
  notes: string;
  date: string; // YYYY-MM-DD
  createdAt: string;
}

export interface CitationRef {
  docId: string;
  docTitle: string;
  category: string;
  snippet: string;
}

export interface PendingMemoryProposal {
  id: string;
  category: MemoryCategory;
  title: string;
  content: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  citations?: CitationRef[];
  actionsExecuted?: string[];
  attachment?: {
    name: string;
    mimeType: string;
  };
  error?: boolean;
}

export interface LifeScoreCategories {
  productivity: boolean;
  learning: boolean;
  activity: boolean;
  goals: boolean;
  finance: boolean;
}

export type AccentPaletteId =
  | 'neon-duo'
  | 'cyan-blue'
  | 'emerald-mint'
  | 'lavender-indigo'
  | 'amber-coral';

export type IconDesignId = 'orbit' | 'prism' | 'pulse' | 'shield' | 'spark';

export type PlanTier = 'standard' | 'pro';

export type BackgroundJobStatus = 'queued' | 'running' | 'completed' | 'failed';

export interface BackgroundJob {
  id: string;
  title: string;
  prompt: string;
  category: 'research' | 'draft' | 'plan' | 'summary';
  status: BackgroundJobStatus;
  runMode: 'overnight' | 'immediate';
  createdAt: string;
  completedAt?: string;
  output?: string;
  error?: string;
  reviewed?: boolean;
}

export interface WhatsAppMessageItem {
  id: string;
  sender: string;
  phone: string;
  message: string;
  receivedAt: string;
  priority?: 'urgent' | 'normal' | 'low';
  aiSummary?: string;
  suggestedReply?: string;
  status: 'pending' | 'replied' | 'archived';
}

export interface UsageMetrics {
  aiCallsToday: number;
  backgroundTasksDone: number;
  messagesTriaged: number;
  minutesSavedEstimate: number;
  lastResetDate: string; // YYYY-MM-DD
}

export interface AppSettings {
  userName: string;
  hasCompletedOnboarding: boolean;
  authMode: 'google' | 'guest';
  theme: 'dark' | 'light';
  accentPalette: AccentPaletteId;
  iconDesign: IconDesignId;
  planTier: PlanTier;
  overnightAutoRun: boolean;
  sleepWindowStart: string; // HH:mm
  sleepWindowEnd: string; // HH:mm
  aiProvider: 'gemini' | 'offline-demo';
  aiModel: 'gemini-4-hydrogen' | 'gemini-3.5-flash-lite';
  wakeWordEnabled: boolean;
  wakePhrase: string;
  clapEnabled: boolean;
  clapSensitivity: number; // 15-95
  clapCooldownMs: number;
  alwaysReadyMode: boolean;
  voiceOutputEnabled: boolean;
  memoryMode: 'auto' | 'ask' | 'manual';
  notificationsEnabled: boolean;
  lifeScoreCategories: LifeScoreCategories;
}

export interface ExecutedToolAction {
  name: string;
  args: Record<string, unknown>;
}

export interface LifeScoreBreakdown {
  overall: number;
  hasData: boolean;
  dimensions: {
    key: keyof LifeScoreCategories;
    label: string;
    score: number;
    enabled: boolean;
    summary: string;
  }[];
}
