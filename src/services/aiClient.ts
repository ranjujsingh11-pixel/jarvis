import type {
  AIBackgroundTaskInput,
  AIBackgroundTaskOutput,
  AIChatInput,
  AIChatOutput,
  AIMessageTriageInput,
  AIMessageTriageOutput,
  AIStatusResult,
} from "../server/aiProvider";
import type { PersonalityConfig } from "../types/mylife";

export async function fetchAIStatus(provider = "gemini"): Promise<AIStatusResult> {
  try {
    const res = await fetch(`/api/ai/status?provider=${encodeURIComponent(provider)}`);
    if (!res.ok) {
      throw new Error("Status endpoint unavailable");
    }
    return (await res.json()) as AIStatusResult;
  } catch {
    return {
      configured: false,
      provider,
      supportedModels: ["gemini-4-hydrogen"],
      message: "Unable to reach backend AI proxy.",
    };
  }
}

export async function sendChatToAI(payload: {
  providerId: string;
  message: string;
  history: { role: "user" | "assistant"; content: string }[];
  personality: PersonalityConfig;
  model: string;
  memories: AIChatInput["memories"];
  ragChunks: AIChatInput["ragChunks"];
  contextSummary: string;
  attachment?: AIChatInput["attachment"];
}): Promise<AIChatOutput> {
  const res = await fetch("/api/ai/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.message || "AI request failed.");
  }
  return data as AIChatOutput;
}

export async function fetchDailyInsightsFromAI(payload: {
  providerId: string;
  summaryPayload: string;
  personality: PersonalityConfig;
  model: string;
}): Promise<string[]> {
  const res = await fetch("/api/ai/insights", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.message || "Failed to generate insights.");
  }
  return Array.isArray(data?.insights) ? data.insights : [];
}

export async function extractDocumentTextViaAI(payload: {
  base64Data: string;
  mimeType: string;
  fileName: string;
}): Promise<string> {
  const res = await fetch("/api/knowledge/extract", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.message || "Failed to extract document text.");
  }
  return String(data?.text || "");
}

export async function runBackgroundTaskViaAI(
  payload: AIBackgroundTaskInput & { providerId: string }
): Promise<AIBackgroundTaskOutput> {
  const res = await fetch("/api/ai/background-task", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.message || "Failed to complete background task.");
  }
  return data as AIBackgroundTaskOutput;
}

export async function triageMessageViaAI(
  payload: AIMessageTriageInput & { providerId: string }
): Promise<AIMessageTriageOutput> {
  const res = await fetch("/api/ai/triage-message", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.message || "Failed to triage message.");
  }
  return data as AIMessageTriageOutput;
}
