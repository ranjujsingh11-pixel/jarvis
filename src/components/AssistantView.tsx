import React, { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  BookMarked,
  Check,
  Mic,
  MicOff,
  Paperclip,
  Send,
  Sliders,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type {
  AppSettings,
  ChatMessage,
  OrbState,
  PendingMemoryProposal,
  PersonalityConfig,
  SubScreen,
} from "../types/mylife";
import { AiOrb } from "./AiOrb";

interface AssistantViewProps {
  orbState: OrbState;
  audioLevel: number;
  interimTranscript: string;
  micError?: string | null;
  aiConfigured: boolean;
  aiStatusMessage: string;
  personality: PersonalityConfig;
  settings: AppSettings;
  messages: ChatMessage[];
  pendingMemories: PendingMemoryProposal[];
  onSendMessage: (
    text: string,
    attachment?: { name: string; mimeType: string; base64Data: string }
  ) => Promise<void>;
  onStartVoiceCapture: () => void;
  onStopVoiceCapture: () => void;
  onStopSpeaking: () => void;
  onClearHistory: () => void;
  onApproveMemory: (proposal: PendingMemoryProposal) => void;
  onDismissMemory: (id: string) => void;
  onOpenSubScreen: (screen: SubScreen) => void;
}

const SUGGESTED_COMMANDS = [
  "Summarize my day",
  "Create a high priority task to review notes today",
  "Log 4,500 steps for my morning walk",
  "Open my planner",
];

export const AssistantView: React.FC<AssistantViewProps> = ({
  orbState,
  audioLevel,
  interimTranscript,
  micError,
  aiConfigured,
  aiStatusMessage,
  personality,
  settings,
  messages,
  pendingMemories,
  onSendMessage,
  onStartVoiceCapture,
  onStopVoiceCapture,
  onStopSpeaking,
  onClearHistory,
  onApproveMemory,
  onDismissMemory,
  onOpenSubScreen,
}) => {
  const [input, setInput] = useState("");
  const [attachment, setAttachment] = useState<{
    name: string;
    mimeType: string;
    base64Data: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, pendingMemories]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const base64 = result.includes(",") ? result.split(",")[1] : result;
      setAttachment({
        name: file.name,
        mimeType: file.type || "application/octet-stream",
        base64Data: base64,
      });
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!input.trim() && !attachment) || orbState === "processing") return;
    const text = input;
    const attached = attachment || undefined;
    setInput("");
    setAttachment(null);
    await onSendMessage(text, attached);
  };

  const isOfflineDemo = settings.aiProvider === "offline-demo" || !aiConfigured;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Orbital Control Column */}
      <aside className="lg:col-span-4 glass-card p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              {personality.assistantName}
            </h2>
            <p className="text-xs text-slate-500 dark:text-[#9BAAC4] capitalize">
              {personality.preset} personality · {personality.voiceName} voice
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenSubScreen("personality")}
            className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 dark:border-[#243963] flex items-center justify-center text-slate-600 dark:text-[#9BAAC4] hover:text-slate-900 dark:hover:text-white cursor-pointer"
            title="Open Personality Studio"
          >
            <Sliders className="w-4 h-4" />
          </button>
        </div>

        <div className="py-2 flex flex-col items-center">
          <AiOrb
            state={orbState}
            audioLevel={audioLevel}
            size="lg"
            onClick={() =>
              orbState === "listening" ? onStopVoiceCapture() : onStartVoiceCapture()
            }
          />
          {interimTranscript && (
            <p className="mt-3 text-xs text-center text-[#1677FF] dark:text-[#4DE6C8] italic max-w-xs">
              &ldquo;{interimTranscript}&rdquo;
            </p>
          )}
          {micError && (
            <div className="mt-3 w-full p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-[11px] text-rose-700 dark:text-rose-200 text-center space-y-1.5">
              <p>{micError}</p>
              <button
                type="button"
                onClick={onStartVoiceCapture}
                className="px-2.5 py-1 rounded-lg bg-white/80 text-slate-900 font-semibold cursor-pointer"
              >
                Try Voice Again
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={
              orbState === "listening" ? onStopVoiceCapture : onStartVoiceCapture
            }
            style={
              orbState === "listening"
                ? undefined
                : { backgroundColor: "var(--accent-primary)", color: "#0F172A" }
            }
            className={`min-h-[44px] px-4 py-2 rounded-2xl text-xs font-semibold inline-flex items-center gap-2 transition-all shadow-sm cursor-pointer ${
              orbState === "listening"
                ? "bg-rose-600 text-white hover:bg-rose-700"
                : "hover:opacity-90"
            }`}
          >
            {orbState === "listening" ? (
              <>
                <MicOff className="w-4 h-4" />
                Stop Mic
              </>
            ) : (
              <>
                <Mic className="w-4 h-4" />
                Voice Command
              </>
            )}
          </button>

          {orbState === "speaking" && (
            <button
              type="button"
              onClick={onStopSpeaking}
              className="min-h-[44px] px-3 py-2 rounded-2xl glass-subcard text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <VolumeX className="w-4 h-4" />
              Mute
            </button>
          )}
        </div>

        <div className="border-t border-white/25 dark:border-white/10 pt-4 space-y-2">
          <p className="text-xs font-medium text-slate-500 dark:text-[#9BAAC4]">
            Voice & Action Shortcuts
          </p>
          <div className="space-y-1.5">
            {SUGGESTED_COMMANDS.map((cmd) => (
              <button
                key={cmd}
                type="button"
                onClick={() => onSendMessage(cmd)}
                className="w-full text-left px-3 py-2 rounded-xl glass-subcard hover:bg-white/25 dark:hover:bg-white/12 text-xs text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
              >
                {cmd}
              </button>
            ))}
          </div>
        </div>
      </aside>

      {/* Right Conversation Thread */}
      <section className="lg:col-span-8 glass-card flex flex-col h-[72vh] min-h-[520px] overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-[#1B2B4B] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-base font-semibold text-slate-900 dark:text-white truncate">
              Intelligence Console
            </h1>
            <p className="text-xs text-slate-500 dark:text-[#9BAAC4]">
              {isOfflineDemo
                ? "Offline / Local Command Mode (Cloud Gemini disconnected)"
                : `Connected · ${settings.aiModel} · RAG & Tool Calling active`}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onOpenSubScreen("memory")}
              className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#243963] text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#111F42] cursor-pointer whitespace-nowrap"
            >
              Memory
            </button>
            {messages.length > 0 && (
              <button
                type="button"
                onClick={onClearHistory}
                className="min-h-[38px] min-w-[38px] rounded-lg border border-slate-200 dark:border-[#243963] flex items-center justify-center text-slate-500 hover:text-red-500 cursor-pointer"
                title="Clear conversation"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Honest Offline / Unconfigured Notice */}
        {isOfflineDemo && (
          <div className="mx-6 mt-4 p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 flex items-start gap-3">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
              <strong className="font-semibold">
                {settings.aiProvider === "offline-demo"
                  ? "Offline Mode Enabled:"
                  : "Gemini Provider Unconfigured:"}
              </strong>{" "}
              {settings.aiProvider === "offline-demo"
                ? "Local navigation and deterministic commands still work offline. Switch back to Gemini in Settings for full AI reasoning."
                : aiStatusMessage}
            </div>
          </div>
        )}

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto space-y-3">
              <Volume2 className="w-8 h-8 text-[#00D9FF]/80" />
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                {personality.assistantName} is standing by
              </h3>
              <p className="text-sm text-slate-600 dark:text-[#9BAAC4] leading-relaxed">
                Ask complex questions, analyze images or documents, query your Knowledge Hub notes, or issue commands like &ldquo;Create a reminder for 6 PM&rdquo; or &ldquo;Open my planner.&rdquo;
              </p>
            </div>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed space-y-2 ${
                    m.role === "user"
                      ? "bg-[#1677FF]/90 backdrop-blur-md text-white shadow-sm border border-white/25"
                      : m.error
                      ? "bg-rose-500/15 backdrop-blur-md border border-rose-500/35 text-rose-900 dark:text-rose-200"
                      : "glass-subcard text-slate-900 dark:text-slate-100"
                  }`}
                >
                  {m.attachment && (
                    <div className="text-xs opacity-80 pb-1 border-b border-white/20">
                      Attached: {m.attachment.name}
                    </div>
                  )}
                  <div className="whitespace-pre-wrap">{m.content}</div>

                  {m.actionsExecuted && m.actionsExecuted.length > 0 && (
                    <div className="pt-2 border-t border-slate-200/60 dark:border-white/10 text-xs text-slate-600 dark:text-[#00D9FF]">
                      Actions: {m.actionsExecuted.join(" · ")}
                    </div>
                  )}

                  {m.citations && m.citations.length > 0 && (
                    <div className="pt-2 border-t border-slate-200/60 dark:border-white/10 space-y-1">
                      <p className="text-[11px] font-medium text-slate-500 dark:text-[#9BAAC4] inline-flex items-center gap-1">
                        <BookMarked className="w-3 h-3" />
                        Knowledge Hub Sources
                      </p>
                      <div className="text-xs text-slate-600 dark:text-slate-300">
                        {Array.from(new Set(m.citations.map((c) => c.docTitle))).join(" · ")}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}

          {/* Pending Memory Permission Proposals */}
          {pendingMemories.map((prop) => (
            <div
              key={prop.id}
              className="rounded-xl bg-slate-50 dark:bg-[#070F22] border border-[#1677FF]/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-0.5">
                <p className="text-xs font-semibold text-[#1677FF] dark:text-[#00D9FF]">
                  Memory Permission Request · {prop.category}
                </p>
                <p className="text-sm text-slate-800 dark:text-white font-medium">
                  {prop.title}: <span className="font-normal">{prop.content}</span>
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onApproveMemory(prop)}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#1677FF] text-white text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => onDismissMemory(prop.id)}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#243963] text-xs text-slate-600 dark:text-[#9BAAC4] cursor-pointer"
                >
                  Ignore
                </button>
              </div>
            </div>
          ))}
          <div ref={scrollEndRef} />
        </div>

        {/* Composer */}
        <form
          onSubmit={handleSubmit}
          className="p-4 border-t border-white/25 dark:border-white/10 space-y-2"
        >
          {attachment && (
            <div className="flex items-center justify-between px-3 py-1.5 rounded-xl glass-subcard text-xs text-slate-700 dark:text-slate-200">
              <span className="truncate">Attachment: {attachment.name}</span>
              <button
                type="button"
                onClick={() => setAttachment(null)}
                className="p-1 hover:text-red-500 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,.pdf,.txt,.md,.csv,.json"
              onChange={handleFileSelect}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[44px] min-w-[44px] rounded-2xl glass-subcard flex items-center justify-center text-slate-600 dark:text-[#CBD5E1] hover:text-slate-900 dark:hover:text-white cursor-pointer"
              title="Attach image or document"
            >
              <Paperclip className="w-4 h-4" />
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Message ${personality.assistantName}...`}
              className="flex-1 min-h-[44px] px-4 rounded-2xl glass-subcard text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={(!input.trim() && !attachment) || orbState === "processing"}
              style={{ backgroundColor: "var(--accent-primary)", color: "#0F172A" }}
              className="min-h-[44px] px-4 rounded-2xl hover:opacity-90 disabled:opacity-45 text-sm font-semibold inline-flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
};
