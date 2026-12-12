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

async function parseJsonSafe<T>(res: Response, fallbackMsg: string): Promise<T> {
  const raw = await res.text();
  let parsed: Record<string, unknown> | null = null;
  try {
    parsed = raw ? (JSON.parse(raw) as Record<string, unknown>) : null;
  } catch {
    parsed = null;
  }

  if (!res.ok) {
    if (res.status === 404) {
      throw new Error(
        "AI service returned HTTP 404. Verify the backend server is running or publish your app URL."
      );
    }
    const serverMsg =
      parsed && typeof parsed.message === "string" ? parsed.message : "";
    throw new Error(serverMsg || `${fallbackMsg} (HTTP ${res.status})`);
  }

  if (!parsed) {
    throw new Error(`${fallbackMsg} (Invalid server response)`);
  }
  return parsed as T;
}

export async function fetchAIStatus(provider = "gemini"): Promise<AIStatusResult> {
  try {
    const res = await fetch(`/api/ai/status?provider=${encodeURIComponent(provider)}`);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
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
  return parseJsonSafe<AIChatOutput>(res, "AI request failed.");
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
  const data = await parseJsonSafe<{ insights?: string[] }>(
    res,
    "Failed to generate insights."
  );
  return Array.isArray(data.insights) ? data.insights : [];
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
  const data = await parseJsonSafe<{ text?: string }>(
    res,
    "Failed to extract document text."
  );
  return String(data.text || "");
}

export async function runBackgroundTaskViaAI(
  payload: AIBackgroundTaskInput & { providerId: string }
): Promise<AIBackgroundTaskOutput> {
  const res = await fetch("/api/ai/background-task", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return parseJsonSafe<AIBackgroundTaskOutput>(res, "Failed to complete background task.");
}

export async function triageMessageViaAI(
  payload: AIMessageTriageInput & { providerId: string }
): Promise<AIMessageTriageOutput> {
  const res = await fetch("/api/ai/triage-message", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return parseJsonSafe<AIMessageTriageOutput>(res, "Failed to triage message.");
}
