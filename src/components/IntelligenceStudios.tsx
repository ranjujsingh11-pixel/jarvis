import React, { useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  Brain,
  FileText,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
} from "lucide-react";
import type {
  KnowledgeChunk,
  KnowledgeDocument,
  MemoryCategory,
  MemoryEntry,
  PersonalityConfig,
  PersonalityPreset,
  VoiceChoice,
} from "../types/mylife";
import { retrieveRelevantChunks } from "../utils/rag";

/* ==================== PERSONALITY STUDIO ==================== */
interface PersonalityStudioViewProps {
  personality: PersonalityConfig;
  onSavePersonality: (next: PersonalityConfig) => void;
  onTestVoice: (cfg: PersonalityConfig) => void;
  onBack: () => void;
}

const PRESETS: { id: PersonalityPreset; label: string; desc: string; defaultTone: string; formality: number; humor: number }[] = [
  {
    id: "jarvis",
    label: "JARVIS",
    desc: "Intelligent, calm, articulate, and politely direct.",
    defaultTone: "Calm, intelligent, politely direct, and proactive",
    formality: 72,
    humor: 25,
  },
  {
    id: "friendly",
    label: "Friendly",
    desc: "Warm, casual, and conversational.",
    defaultTone: "Warm, approachable, and conversational",
    formality: 30,
    humor: 55,
  },
  {
    id: "professional",
    label: "Professional",
    desc: "Executive, structured, and business-oriented.",
    defaultTone: "Crisp, executive, and structured",
    formality: 90,
    humor: 10,
  },
  {
    id: "teacher",
    label: "Teacher",
    desc: "Patiently explains concepts step by step.",
    defaultTone: "Clear, patient, and step-by-step instructional",
    formality: 55,
    humor: 25,
  },
  {
    id: "funny",
    label: "Funny",
    desc: "Witty, playful, and entertaining.",
    defaultTone: "Playful, witty, and lighthearted",
    formality: 20,
    humor: 88,
  },
  {
    id: "motivational",
    label: "Motivational",
    desc: "Encouraging, focused, and supportive.",
    defaultTone: "Uplifting, energizing, and action-focused",
    formality: 45,
    humor: 30,
  },
  {
    id: "custom",
    label: "Custom",
    desc: "Design your own assistant persona and directives.",
    defaultTone: "Custom user-defined voice",
    formality: 50,
    humor: 40,
  },
];

const VOICES: { id: VoiceChoice; desc: string }[] = [
  { id: "Charon", desc: "Deep, composed, JARVIS-inspired" },
  { id: "Fenrir", desc: "Clear, authoritative, crisp" },
  { id: "Kore", desc: "Warm, articulate, balanced" },
  { id: "Puck", desc: "Energetic, expressive, bright" },
  { id: "Zephyr", desc: "Calm, smooth, understated" },
];

export const PersonalityStudioView: React.FC<PersonalityStudioViewProps> = ({
  personality,
  onSavePersonality,
  onTestVoice,
  onBack,
}) => {
  const [draft, setDraft] = useState<PersonalityConfig>(personality);
  const [savedNotice, setSavedNotice] = useState(false);

  const selectPreset = (p: (typeof PRESETS)[number]) => {
    const next: PersonalityConfig = {
      ...draft,
      preset: p.id,
      tone: p.defaultTone,
      formality: p.formality,
      humorLevel: p.humor,
    };
    setDraft(next);
    onSavePersonality(next);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSavePersonality(draft);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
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
              Personality Studio
            </h1>
            <p className="text-xs text-slate-500 dark:text-[#9BAAC4]">
              Changes persist immediately and shape every future response
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onTestVoice(draft)}
          className="min-h-[40px] px-4 rounded-xl border border-slate-200 dark:border-[#243963] text-xs font-medium text-slate-800 dark:text-white inline-flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-[#111F42] cursor-pointer"
        >
          <Volume2 className="w-4 h-4 text-[#00D9FF]" />
          Preview Voice
        </button>
      </div>

      {/* Preset Selector */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {PRESETS.map((p) => {
          const active = draft.preset === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => selectPreset(p)}
              className={`text-left p-4 rounded-2xl border transition-colors cursor-pointer ${
                active
                  ? "bg-[#1677FF]/10 border-[#1677FF] dark:border-[#00D9FF]"
                  : "bg-white dark:bg-[#0B1530] border-slate-200 dark:border-[#1B2B4B] hover:border-[#1677FF]/50"
              }`}
            >
              <p className="text-sm font-semibold text-slate-900 dark:text-white">{p.label}</p>
              <p className="mt-1 text-xs text-slate-600 dark:text-[#9BAAC4] leading-relaxed">
                {p.desc}
              </p>
            </button>
          );
        })}
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-2xl bg-white dark:bg-[#0B1530] border border-slate-200 dark:border-[#1B2B4B] p-6 space-y-5"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-600 dark:text-[#9BAAC4]">
              Assistant Name
            </label>
            <input
              type="text"
              value={draft.assistantName}
              onChange={(e) => setDraft({ ...draft, assistantName: e.target.value })}
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#070F22] border border-slate-200 dark:border-[#1B2B4B] text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-600 dark:text-[#9BAAC4]">
              Primary Language
            </label>
            <select
              value={draft.language}
              onChange={(e) => setDraft({ ...draft, language: e.target.value })}
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#070F22] border border-slate-200 dark:border-[#1B2B4B] text-sm text-slate-900 dark:text-white"
            >
              <option>English</option>
              <option>Spanish</option>
              <option>French</option>
              <option>German</option>
              <option>Hindi</option>
              <option>Japanese</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-600 dark:text-[#9BAAC4]">
              Response Length
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(["concise", "balanced", "detailed"] as const).map((len) => (
                <button
                  key={len}
                  type="button"
                  onClick={() => setDraft({ ...draft, responseLength: len })}
                  className={`min-h-[40px] rounded-xl text-xs font-medium capitalize border cursor-pointer ${
                    draft.responseLength === len
                      ? "bg-[#1677FF] border-[#1677FF] text-white"
                      : "bg-slate-50 dark:bg-[#070F22] border-slate-200 dark:border-[#1B2B4B] text-slate-700 dark:text-[#9BAAC4]"
                  }`}
                >
                  {len}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-600 dark:text-[#9BAAC4]">
              Voice Persona
            </label>
            <select
              value={draft.voiceName}
              onChange={(e) => setDraft({ ...draft, voiceName: e.target.value as VoiceChoice })}
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#070F22] border border-slate-200 dark:border-[#1B2B4B] text-sm text-slate-900 dark:text-white"
            >
              {VOICES.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.id} — {v.desc}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-slate-600 dark:text-[#9BAAC4]">
            Tone Directive
          </label>
          <input
            type="text"
            value={draft.tone}
            onChange={(e) => setDraft({ ...draft, tone: e.target.value })}
            className="w-full min-h-[42px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#070F22] border border-slate-200 dark:border-[#1B2B4B] text-sm text-slate-900 dark:text-white"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-slate-600 dark:text-[#9BAAC4]">Formality</span>
              <span className="font-mono-tabular text-slate-900 dark:text-white">
                {draft.formality}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={draft.formality}
              onChange={(e) => setDraft({ ...draft, formality: Number(e.target.value) })}
              className="w-full accent-[#1677FF]"
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-slate-600 dark:text-[#9BAAC4]">Humor Level</span>
              <span className="font-mono-tabular text-slate-900 dark:text-white">
                {draft.humorLevel}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={draft.humorLevel}
              onChange={(e) => setDraft({ ...draft, humorLevel: Number(e.target.value) })}
              className="w-full accent-[#00D9FF]"
            />
          </div>
        </div>

        {draft.preset === "custom" && (
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-600 dark:text-[#9BAAC4]">
              Custom Personality Instructions
            </label>
            <textarea
              rows={3}
              value={draft.customPrompt}
              onChange={(e) => setDraft({ ...draft, customPrompt: e.target.value })}
              placeholder="Describe exactly how your assistant should think, speak, and prioritize..."
              className="w-full p-3 rounded-xl bg-slate-50 dark:bg-[#070F22] border border-slate-200 dark:border-[#1B2B4B] text-sm text-slate-900 dark:text-white"
            />
          </div>
        )}

        <div className="flex items-center justify-between gap-4 pt-2">
          <span className="text-xs text-emerald-600 dark:text-emerald-400">
            {savedNotice ? "Personality configuration saved." : ""}
          </span>
          <button
            type="submit"
            className="min-h-[44px] px-6 rounded-xl bg-[#1677FF] hover:bg-[#1262D6] text-white text-sm font-medium cursor-pointer"
          >
            Save Personality
          </button>
        </div>
      </form>
    </div>
  );
};

/* ==================== AI MEMORY SYSTEM ==================== */
interface MemoryViewProps {
  memories: MemoryEntry[];
  memoryMode: "auto" | "ask" | "manual";
  onChangeMemoryMode: (mode: "auto" | "ask" | "manual") => void;
  onAddMemory: (m: Omit<MemoryEntry, "id" | "createdAt" | "updatedAt">) => void;
  onUpdateMemory: (m: MemoryEntry) => void;
  onDeleteMemory: (id: string) => void;
  onBack: () => void;
}

const MEMORY_CATS: { id: MemoryCategory; label: string }[] = [
  { id: "personal", label: "Personal" },
  { id: "activity", label: "Activity" },
  { id: "learning", label: "Learning" },
  { id: "conversation", label: "Conversation" },
];

export const MemoryView: React.FC<MemoryViewProps> = ({
  memories,
  memoryMode,
  onChangeMemoryMode,
  onAddMemory,
  onUpdateMemory,
  onDeleteMemory,
  onBack,
}) => {
  const [filterCat, setFilterCat] = useState<"all" | MemoryCategory>("all");
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [category, setCategory] = useState<MemoryCategory>("personal");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return memories
      .filter((m) => (filterCat === "all" ? true : m.category === filterCat))
      .filter((m) =>
        q
          ? m.title.toLowerCase().includes(q) || m.content.toLowerCase().includes(q)
          : true
      );
  }, [memories, filterCat, search]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    if (editingId) {
      const existing = memories.find((m) => m.id === editingId);
      if (existing) {
        onUpdateMemory({
          ...existing,
          category,
          title: title.trim(),
          content: content.trim(),
          updatedAt: new Date().toISOString(),
        });
      }
      setEditingId(null);
    } else {
      onAddMemory({
        category,
        title: title.trim(),
        content: content.trim(),
        source: "manual",
      });
    }
    setTitle("");
    setContent("");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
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
              AI Memory System
            </h1>
            <p className="text-xs text-slate-500 dark:text-[#9BAAC4]">
              Inspect, edit, or delete persistent personal context. Sensitive details are never collected silently.
            </p>
          </div>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-[#0B1530] border border-slate-200 dark:border-[#1B2B4B] self-start">
          {(
            [
              { id: "auto", label: "Auto Save" },
              { id: "ask", label: "Ask Permission" },
              { id: "manual", label: "Manual Only" },
            ] as const
          ).map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => onChangeMemoryMode(mode.id)}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
                memoryMode === mode.id
                  ? "bg-[#1677FF] text-white"
                  : "text-slate-600 dark:text-[#9BAAC4]"
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#0B1530] border border-slate-200 dark:border-[#1B2B4B] p-6 space-y-4"
        >
          <div className="flex items-center gap-2">
            <Brain className="w-4 h-4 text-[#00D9FF]" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              {editingId ? "Update Memory" : "Save Memory"}
            </h2>
          </div>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as MemoryCategory)}
            className="w-full min-h-[42px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#070F22] border border-slate-200 dark:border-[#1B2B4B] text-sm text-slate-900 dark:text-white"
          >
            {MEMORY_CATS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label} Memory
              </option>
            ))}
          </select>

          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Label (e.g., Learning Goal)"
            className="w-full min-h-[42px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#070F22] border border-slate-200 dark:border-[#1B2B4B] text-sm text-slate-900 dark:text-white"
          />

          <textarea
            rows={4}
            required
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Detail the assistant should remember..."
            className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-[#070F22] border border-slate-200 dark:border-[#1B2B4B] text-sm text-slate-900 dark:text-white"
          />

          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#1677FF] hover:bg-[#1262D6] text-white text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {editingId ? "Save Changes" : "Store Memory"}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setTitle("");
                  setContent("");
                }}
                className="min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-[#243963] text-xs text-slate-600 dark:text-[#9BAAC4] cursor-pointer"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="lg:col-span-8 rounded-2xl bg-white dark:bg-[#0B1530] border border-slate-200 dark:border-[#1B2B4B] p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#070F22]">
              <button
                type="button"
                onClick={() => setFilterCat("all")}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                  filterCat === "all"
                    ? "bg-white dark:bg-[#1677FF] text-slate-900 dark:text-white"
                    : "text-slate-600 dark:text-[#9BAAC4]"
                }`}
              >
                All
              </button>
              {MEMORY_CATS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setFilterCat(c.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                    filterCat === c.id
                      ? "bg-white dark:bg-[#1677FF] text-slate-900 dark:text-white"
                      : "text-slate-600 dark:text-[#9BAAC4]"
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search memories..."
                className="min-h-[38px] pl-8 pr-3 rounded-xl bg-slate-50 dark:bg-[#070F22] border border-slate-200 dark:border-[#1B2B4B] text-xs text-slate-900 dark:text-white"
              />
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="py-12 text-center border border-dashed border-slate-200 dark:border-[#1B2B4B] rounded-xl">
              <p className="text-sm text-slate-600 dark:text-[#9BAAC4]">
                No saved memories match your filter. Add preferences, goals, or study context to personalize responses.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-[#152447]">
              {filtered.map((mem) => (
                <div key={mem.id} className="py-3.5 flex items-start justify-between gap-4">
                  <div className="min-w-0 space-y-1">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {mem.title}
                    </p>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {mem.content}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-[#9BAAC4] capitalize">
                      {mem.category} · {mem.source} · Updated {mem.updatedAt.slice(0, 10)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(mem.id);
                        setCategory(mem.category);
                        setTitle(mem.title);
                        setContent(mem.content);
                      }}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#1677FF] dark:text-[#00D9FF] hover:bg-slate-100 dark:hover:bg-[#111F42] cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteMemory(mem.id)}
                      className="min-h-[34px] min-w-[34px] rounded-lg flex items-center justify-center text-slate-500 hover:text-red-500 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* ==================== KNOWLEDGE HUB (RAG) ==================== */
interface KnowledgeHubViewProps {
  docs: KnowledgeDocument[];
  chunks: KnowledgeChunk[];
  aiConfigured: boolean;
  onAddDocument: (params: {
    title: string;
    category: string;
    fileType: "pdf" | "text" | "note";
    rawContent: string;
    sizeBytes: number;
  }) => void;
  onExtractPdf: (base64Data: string, mimeType: string, fileName: string) => Promise<string>;
  onDeleteDocument: (docId: string) => void;
  onAskAboutDoc: (prompt: string) => void;
  onBack: () => void;
}

export const KnowledgeHubView: React.FC<KnowledgeHubViewProps> = ({
  docs,
  chunks,
  aiConfigured,
  onAddDocument,
  onExtractPdf,
  onDeleteDocument,
  onAskAboutDoc,
  onBack,
}) => {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Notes");
  const [noteBody, setNoteBody] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const searchHits = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return retrieveRelevantChunks(searchQuery, chunks, 6);
  }, [searchQuery, chunks]);

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !noteBody.trim()) return;
    onAddDocument({
      title: title.trim(),
      category: category.trim() || "Notes",
      fileType: "note",
      rawContent: noteBody.trim(),
      sizeBytes: new Blob([noteBody]).size,
    });
    setTitle("");
    setNoteBody("");
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setUploading(true);

    try {
      const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
      if (isPdf) {
        if (!aiConfigured) {
          throw new Error("PDF text extraction requires an active Gemini API connection. Text/Markdown files work offline.");
        }
        const base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
            const res = typeof reader.result === "string" ? reader.result : "";
            resolve(res.includes(",") ? res.split(",")[1] : res);
          };
          reader.onerror = () => reject(new Error("Failed to read file."));
          reader.readAsDataURL(file);
        });
        const extracted = await onExtractPdf(base64, "application/pdf", file.name);
        if (!extracted.trim()) {
          throw new Error("No readable text could be extracted from this PDF.");
        }
        onAddDocument({
          title: file.name,
          category: category || "Documents",
          fileType: "pdf",
          rawContent: extracted,
          sizeBytes: file.size,
        });
      } else {
        const text = await file.text();
        if (!text.trim()) {
          throw new Error("Selected file is empty.");
        }
        onAddDocument({
          title: file.name,
          category: category || "Documents",
          fileType: "text",
          rawContent: text,
          sizeBytes: file.size,
        });
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Failed to import file.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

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
            Knowledge Hub — Teach Your AI
          </h1>
          <p className="text-xs text-slate-500 dark:text-[#9BAAC4]">
            Documents are indexed locally into searchable RAG chunks. Answers retrieve relevant passages and cite source titles.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 space-y-6">
          {/* File Importer */}
          <div className="rounded-2xl bg-white dark:bg-[#0B1530] border border-slate-200 dark:border-[#1B2B4B] p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Upload PDF or Text File
            </h2>
            <input
              ref={fileRef}
              type="file"
              accept=".pdf,.txt,.md,.csv,.json"
              onChange={handleFileUpload}
              className="hidden"
            />
            <div className="space-y-2">
              <label className="text-xs text-slate-500 dark:text-[#9BAAC4]">Category</label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="e.g., Study, Architecture, Finance"
                className="w-full min-h-[40px] px-3 rounded-xl bg-slate-50 dark:bg-[#070F22] border border-slate-200 dark:border-[#1B2B4B] text-sm text-slate-900 dark:text-white"
              />
            </div>
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
              className="w-full min-h-[48px] px-4 rounded-xl border-2 border-dashed border-[#1677FF]/50 hover:border-[#00D9FF] bg-[#1677FF]/5 text-sm font-medium text-[#1677FF] dark:text-[#00D9FF] inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              {uploading ? "Indexing document..." : "Choose .pdf, .txt, .md, or .csv"}
            </button>
            {uploadError && (
              <p className="text-xs text-red-600 dark:text-red-400">{uploadError}</p>
            )}
          </div>

          {/* Manual Knowledge Note */}
          <form
            onSubmit={handleSaveNote}
            className="rounded-2xl bg-white dark:bg-[#0B1530] border border-slate-200 dark:border-[#1B2B4B] p-6 space-y-4"
          >
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Add Manual Note
            </h2>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Note title..."
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#070F22] border border-slate-200 dark:border-[#1B2B4B] text-sm text-slate-900 dark:text-white"
            />
            <textarea
              rows={5}
              required
              value={noteBody}
              onChange={(e) => setNoteBody(e.target.value)}
              placeholder="Paste reference documentation, study notes, or personal knowledge..."
              className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-[#070F22] border border-slate-200 dark:border-[#1B2B4B] text-sm text-slate-900 dark:text-white"
            />
            <button
              type="submit"
              className="w-full min-h-[44px] px-4 rounded-xl bg-[#1677FF] hover:bg-[#1262D6] text-white text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Index Note
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 space-y-6">
          {/* RAG Retrieval Tester */}
          <div className="rounded-2xl bg-white dark:bg-[#0B1530] border border-slate-200 dark:border-[#1B2B4B] p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Search Knowledge Index ({chunks.length} chunks)
              </h2>
            </div>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search across uploaded documents & notes..."
                className="w-full min-h-[42px] pl-10 pr-4 rounded-xl bg-slate-50 dark:bg-[#070F22] border border-slate-200 dark:border-[#1B2B4B] text-sm text-slate-900 dark:text-white"
              />
            </div>

            {searchQuery.trim() && (
              <div className="space-y-2.5 pt-2">
                {searchHits.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-[#9BAAC4]">
                    No matching excerpts found for &ldquo;{searchQuery}&rdquo;.
                  </p>
                ) : (
                  searchHits.map((hit, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#070F22] border border-slate-200 dark:border-[#1B2B4B] space-y-1.5"
                    >
                      <p className="text-xs font-semibold text-[#1677FF] dark:text-[#00D9FF]">
                        {hit.docTitle} · {hit.category}
                      </p>
                      <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                        {hit.snippet}
                      </p>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Indexed Documents */}
          <div className="rounded-2xl bg-white dark:bg-[#0B1530] border border-slate-200 dark:border-[#1B2B4B] p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Saved Knowledge Sources ({docs.length})
            </h2>
            {docs.length === 0 ? (
              <div className="py-10 text-center border border-dashed border-slate-200 dark:border-[#1B2B4B] rounded-xl">
                <BookOpen className="w-6 h-6 text-slate-400 mx-auto mb-2" />
                <p className="text-sm text-slate-600 dark:text-[#9BAAC4]">
                  Upload PDFs, text files, or notes so MyLife AI can answer questions grounded in your personal library.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-[#152447]">
                {docs.map((doc) => (
                  <div key={doc.id} className="py-3.5 flex items-center justify-between gap-4">
                    <div className="flex items-start gap-3 min-w-0">
                      <FileText className="w-4 h-4 text-[#00D9FF] mt-1 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                          {doc.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-[#9BAAC4] font-mono-tabular">
                          {doc.category} · {doc.fileType.toUpperCase()} · {doc.chunkCount} chunks ·{" "}
                          {Math.max(1, Math.round(doc.sizeBytes / 1024))} KB
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          onAskAboutDoc(`Summarize the key points from "${doc.title}"`)
                        }
                        className="min-h-[34px] px-3 rounded-lg bg-slate-100 dark:bg-[#111F42] text-xs font-medium text-slate-800 dark:text-white inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-[#00D9FF]" />
                        Ask AI
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteDocument(doc.id)}
                        className="min-h-[34px] min-w-[34px] rounded-lg flex items-center justify-center text-slate-500 hover:text-red-500 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
