import {
  Content,
  FunctionDeclaration,
  GenerateContentResponse,
  GoogleGenAI,
  Part,
  Type,
} from "@google/genai";
import type {
  CitationRef,
  ExecutedToolAction,
  PersonalityConfig,
} from "../types/mylife";

export interface AIStatusResult {
  configured: boolean;
  provider: string;
  supportedModels: string[];
  message: string;
}

export interface AIChatInput {
  message: string;
  history: { role: "user" | "assistant"; content: string }[];
  personality: PersonalityConfig;
  model: string;
  memories: { category: string; title: string; content: string }[];
  ragChunks: CitationRef[];
  contextSummary: string;
  attachment?: {
    name: string;
    mimeType: string;
    base64Data: string;
  };
}

export interface AIChatOutput {
  reply: string;
  actions: ExecutedToolAction[];
  citations: CitationRef[];
  modelUsed: string;
}

export interface AIBackgroundTaskInput {
  title: string;
  prompt: string;
  category: "research" | "draft" | "plan" | "summary";
  personality: PersonalityConfig;
  model: string;
  memories: { category: string; title: string; content: string }[];
  contextSummary: string;
}

export interface AIBackgroundTaskOutput {
  output: string;
  modelUsed: string;
}

export interface AIMessageTriageInput {
  channel: "gmail" | "whatsapp";
  sender: string;
  subject?: string;
  body: string;
  personality: PersonalityConfig;
  model: string;
  userName: string;
}

export interface AIMessageTriageOutput {
  priority: "urgent" | "normal" | "low";
  summary: string;
  suggestedReply: string;
}

export interface AIProvider {
  readonly id: string;
  getStatus(): AIStatusResult;
  chat(input: AIChatInput): Promise<AIChatOutput>;
  generateInsights(summaryPayload: string, personality: PersonalityConfig, model: string): Promise<string[]>;
  extractDocument(base64Data: string, mimeType: string, fileName: string): Promise<string>;
  synthesizeSpeech(text: string, voiceName: string, style: string): Promise<string>;
  completeBackgroundTask(input: AIBackgroundTaskInput): Promise<AIBackgroundTaskOutput>;
  triageAndDraftMessage(input: AIMessageTriageInput): Promise<AIMessageTriageOutput>;
}

const VALID_MODELS = new Set(["gemini-4-hydrogen", "gemini-3.5-flash-lite"]);

function getApiKey(): string | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === "MY_GEMINI_API_KEY") {
    return null;
  }
  return key;
}

let cachedAi: GoogleGenAI | null = null;
let cachedTtsAi: GoogleGenAI | null = null;
let cachedKey: string | null = null;

function getClients(): { ai: GoogleGenAI; ttsAi: GoogleGenAI } {
  const key = getApiKey();
  if (!key) {
    throw new AIProviderError("AI_UNCONFIGURED", "Gemini API key is not configured on the server.");
  }
  if (!cachedAi || !cachedTtsAi || cachedKey !== key) {
    cachedKey = key;
    cachedAi = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
    cachedTtsAi = new GoogleGenAI({
      apiKey: key,
      apiVersion: "v1beta",
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return { ai: cachedAi, ttsAi: cachedTtsAi };
}

export class AIProviderError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

const TOOL_DECLARATIONS: FunctionDeclaration[] = [
  {
    name: "create_task",
    description: "Create a new task in the user's Smart Planner.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: "Short clear task title." },
        priority: {
          type: Type.STRING,
          description: "Task priority: low, medium, or high.",
        },
        dueDate: {
          type: Type.STRING,
          description: "Due date in YYYY-MM-DD format. Default to today if unspecified.",
        },
        dueTime: {
          type: Type.STRING,
          description: "Optional due time in HH:mm 24-hour format.",
        },
        notes: { type: Type.STRING, description: "Optional task details." },
      },
      required: ["title"],
    },
  },
  {
    name: "complete_task",
    description: "Mark a matching existing task as completed.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        titleQuery: {
          type: Type.STRING,
          description: "Keywords matching the task title to mark complete.",
        },
      },
      required: ["titleQuery"],
    },
  },
  {
    name: "create_reminder",
    description: "Schedule a reminder with optional recurrence.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: "Reminder title." },
        scheduledAt: {
          type: Type.STRING,
          description: "ISO local datetime string YYYY-MM-DDTHH:mm.",
        },
        recurring: {
          type: Type.STRING,
          description: "Recurrence: none, daily, or weekly.",
        },
      },
      required: ["title"],
    },
  },
  {
    name: "log_expense",
    description: "Log an expense or income transaction in the Expense Tracker.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        type: { type: Type.STRING, description: "expense or income." },
        amount: { type: Type.NUMBER, description: "Positive numeric amount." },
        category: {
          type: Type.STRING,
          description: "Category e.g. Food, Transport, Housing, Study, Health, Salary, Other.",
        },
        description: { type: Type.STRING, description: "Short description of transaction." },
      },
      required: ["amount", "category"],
    },
  },
  {
    name: "log_fitness",
    description: "Log steps or an exercise activity in the Fitness Tracker.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        steps: { type: Type.NUMBER, description: "Number of steps walked." },
        activityType: {
          type: Type.STRING,
          description: "Activity name e.g. Walking, Running, Strength, Cycling, Yoga.",
        },
        durationMinutes: { type: Type.NUMBER, description: "Duration in minutes." },
        notes: { type: Type.STRING, description: "Optional workout note." },
      },
    },
  },
  {
    name: "log_study_session",
    description: "Log a completed or planned study session in the Study Tracker.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        subjectName: { type: Type.STRING, description: "Subject name e.g. Mathematics, Physics, Kotlin." },
        durationMinutes: { type: Type.NUMBER, description: "Study duration in minutes." },
        topic: { type: Type.STRING, description: "Topic studied." },
      },
      required: ["subjectName", "durationMinutes"],
    },
  },
  {
    name: "save_memory",
    description: "Save a durable personal preference, goal, or fact into the AI Memory System.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        category: {
          type: Type.STRING,
          description: "One of: personal, activity, learning, conversation.",
        },
        title: { type: Type.STRING, description: "Concise label for the memory." },
        content: { type: Type.STRING, description: "The factual memory detail to store." },
      },
      required: ["category", "title", "content"],
    },
  },
  {
    name: "navigate_to",
    description: "Open a specific screen or module in MyLife AI.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        screen: {
          type: Type.STRING,
          description:
            "Target screen: home, planner, assistant, insights, profile, personality, memory, knowledge, fitness, expenses, study, settings, privacy.",
        },
      },
      required: ["screen"],
    },
  },
];

function buildSystemInstruction(input: AIChatInput): string {
  const personality = input.personality ?? {
    assistantName: "MyLife AI",
    preset: "jarvis",
    tone: "Calm, intelligent, politely direct",
    responseLength: "balanced",
    language: "English",
    formality: 70,
    humorLevel: 25,
    voiceName: "Charon",
    customPrompt: "",
  };
  const memories = Array.isArray(input.memories) ? input.memories : [];
  const ragChunks = Array.isArray(input.ragChunks) ? input.ragChunks : [];
  const contextSummary = input.contextSummary || "";
  const presetDirections: Record<string, string> = {
    jarvis:
      "You are modeled after JARVIS: calm, hyper-capable, articulate, politely direct, subtly witty when appropriate, and deeply organized.",
    friendly:
      "You are warm, approachable, conversational, and encouraging like a trusted friend.",
    professional:
      "You are crisp, executive, structured, and business-oriented.",
    teacher:
      "You are a patient, clear educator who explains concepts step by step with examples.",
    funny:
      "You are clever, playful, and entertaining while still delivering accurate, helpful answers.",
    motivational:
      "You are energizing, uplifting, and action-oriented, helping the user stay focused on momentum.",
    custom: personality.customPrompt || "Follow the user's custom tone and guidance carefully.",
  };

  const lengthRule =
    personality.responseLength === "concise"
      ? "Keep responses tight and concise (1-3 sentences unless detailed analysis is explicitly requested)."
      : personality.responseLength === "detailed"
      ? "Provide thorough, well-structured explanations with clear headings or steps when useful."
      : "Use balanced response length: clear and thorough without unnecessary fluff.";

  const memoryBlock =
    memories.length > 0
      ? memories
          .slice(0, 18)
          .map((m) => `- [${m.category.toUpperCase()}] ${m.title}: ${m.content}`)
          .join("\n")
      : "No saved memories yet.";

  const ragBlock =
    ragChunks.length > 0
      ? ragChunks
          .map(
            (c, i) =>
              `[Doc ${i + 1}: "${c.docTitle}" | Category: ${c.category}]\n${c.snippet}`
          )
          .join("\n\n")
      : "No matching Knowledge Hub excerpts for this query.";

  return [
    `Your name is "${personality.assistantName || "MyLife AI"}".`,
    presetDirections[personality.preset] ?? presetDirections.jarvis,
    `Requested tone: ${personality.tone}. Formality: ${personality.formality}/100. Humor: ${personality.humorLevel}/100. Preferred response language: ${personality.language || "English"}.`,
    lengthRule,
    "",
    "OPERATIONAL RULES:",
    "1. You have real tool functions to create tasks, complete tasks, create reminders, log expenses, log fitness, log study sessions, save memories, and navigate screens. Whenever the user asks to perform one of these actions, CALL the corresponding tool immediately instead of merely saying you will.",
    "2. Never invent user data, step counts, balances, or schedule items that are not in the LIVE USER CONTEXT below.",
    "3. When Knowledge Hub excerpts are provided below and relevant, ground your answer in them and explicitly cite the source document title(s) in your reply.",
    "4. Do not claim you have permanently memorized uploaded files outside the Knowledge Hub.",
    "",
    "LIVE USER CONTEXT:",
    contextSummary || "No live entries recorded yet.",
    "",
    "SAVED PERSONAL MEMORIES:",
    memoryBlock,
    "",
    "RETRIEVED KNOWLEDGE HUB EXCERPTS (RAG):",
    ragBlock,
  ].join("\n");
}

export class GeminiProvider implements AIProvider {
  readonly id = "gemini";

  getStatus(): AIStatusResult {
    const key = getApiKey();
    if (!key) {
      return {
        configured: false,
        provider: this.id,
        supportedModels: Array.from(VALID_MODELS),
        message: "GEMINI_API_KEY is not configured. Configure it in Settings > Secrets to enable live Gemini intelligence.",
      };
    }
    return {
      configured: true,
      provider: this.id,
      supportedModels: Array.from(VALID_MODELS),
      message: "Gemini API connected via server-side proxy.",
    };
  }

  async chat(input: AIChatInput): Promise<AIChatOutput> {
    const { ai } = getClients();
    const model = VALID_MODELS.has(input.model) ? input.model : "gemini-4-hydrogen";
    const systemInstruction = buildSystemInstruction(input);

    const contents: Content[] = (Array.isArray(input.history) ? input.history : []).slice(-12).map((h) => ({
      role: h.role === "assistant" ? "model" : "user",
      parts: [{ text: h.content }],
    }));

    const currentParts: Part[] = [];
    if (input.attachment?.base64Data) {
      currentParts.push({
        inlineData: {
          mimeType: input.attachment.mimeType || "application/octet-stream",
          data: input.attachment.base64Data,
        },
      });
    }
    currentParts.push({
      text: input.message.trim() || (input.attachment ? `Analyze attached file: ${input.attachment.name}` : "Hello"),
    });
    contents.push({ role: "user", parts: currentParts });

    const tools = [{ functionDeclarations: TOOL_DECLARATIONS }];

    const response1: GenerateContentResponse = await ai.models.generateContent({
      model,
      contents,
      config: {
        systemInstruction,
        tools,
      },
    });

    const actions: ExecutedToolAction[] = [];
    const functionCalls = response1.functionCalls;

    if (functionCalls && functionCalls.length > 0) {
      for (const fc of functionCalls) {
        if (fc.name) {
          actions.push({
            name: fc.name,
            args: (fc.args as Record<string, unknown>) || {},
          });
        }
      }

      const previousContent = response1.candidates?.[0]?.content;
      if (previousContent) {
        const functionResponseParts: Part[] = functionCalls.map((fc) => ({
          functionResponse: {
            id: fc.id,
            name: fc.name || "action",
            response: {
              status: "queued_for_execution",
              executedAction: fc.name,
              args: fc.args || {},
            },
          },
        }));

        const response2 = await ai.models.generateContent({
          model,
          contents: [
            ...contents,
            previousContent,
            { role: "user", parts: functionResponseParts },
          ],
          config: {
            systemInstruction,
            tools,
          },
        });

        const finalText = (response2.text || "").trim();
        return {
          reply:
            finalText ||
            `Completed ${actions.map((a) => a.name.replace(/_/g, " ")).join(", ")}.`,
          actions,
          citations: Array.isArray(input.ragChunks) ? input.ragChunks : [],
          modelUsed: model,
        };
      }
    }

    return {
      reply: (response1.text || "").trim() || "I processed your request, though no text response was returned.",
      actions,
      citations: Array.isArray(input.ragChunks) ? input.ragChunks : [],
      modelUsed: model,
    };
  }

  async generateInsights(
    summaryPayload: string,
    personality: PersonalityConfig,
    model: string
  ): Promise<string[]> {
    const { ai } = getClients();
    const chosenModel = VALID_MODELS.has(model) ? model : "gemini-4-hydrogen";
    const response = await ai.models.generateContent({
      model: chosenModel,
      contents: [
        "Generate 3 crisp, actionable daily insights strictly based on the user's actual data below.",
        "If a category has zero entries, do NOT invent statistics for it—only comment on real recorded numbers or gently note what hasn't been logged yet.",
        `Tone: ${personality?.preset || "jarvis"} (${personality?.tone || "calm and insightful"}).`,
        "",
        "USER DATA:",
        summaryPayload,
      ].join("\n"),
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
      },
    });

    const raw = (response.text || "[]").trim();
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter((item): item is string => typeof item === "string" && item.trim().length > 0).slice(0, 4);
      }
    } catch {
      // Fallback split if JSON parsing fails
    }
    return raw ? [raw] : [];
  }

  async extractDocument(base64Data: string, mimeType: string, fileName: string): Promise<string> {
    const { ai } = getClients();
    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: mimeType || "application/pdf",
              data: base64Data,
            },
          },
          {
            text: `Extract all readable text, headings, key facts, and structured bullet points verbatim or cleanly formatted from "${fileName}" for a local knowledge search index. Output plain readable text only without commentary.`,
          },
        ],
      },
    });

    return (response.text || "").trim();
  }

  async synthesizeSpeech(text: string, voiceName: string, style: string): Promise<string> {
    const { ttsAi } = getClients();
    const cleanText = text.replace(/[*_`#]/g, "").slice(0, 900);
    const allowedVoices = new Set(["Puck", "Charon", "Kore", "Fenrir", "Zephyr", "Aoede"]);
    const selectedVoice = allowedVoices.has(voiceName) ? voiceName : "Charon";

    const response = await ttsAi.models.generateContent({
      model: "gemini-3.8-flash-lite-tts",
      contents: [
        {
          role: "user",
          parts: [
            {
              text: cleanText,
              speechMetadata: {
                style: style || "Calm, articulate, intelligent personal assistant",
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: selectedVoice },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      throw new AIProviderError("TTS_EMPTY", "No audio payload was returned by the TTS model.");
    }
    return base64Audio;
  }

  async completeBackgroundTask(input: AIBackgroundTaskInput): Promise<AIBackgroundTaskOutput> {
    const { ai } = getClients();
    const model = VALID_MODELS.has(input.model) ? input.model : "gemini-4-hydrogen";
    const memoryLines = (Array.isArray(input.memories) ? input.memories : [])
      .slice(0, 12)
      .map((m) => `- ${m.title}: ${m.content}`)
      .join("\n");

    const promptText = [
      `You are ${input.personality?.assistantName || "MyLife AI"} completing an autonomous background task while the user rests or works.`,
      `Task Category: ${input.category}`,
      `Task Title: ${input.title}`,
      `Instructions: ${input.prompt}`,
      `Tone: ${input.personality?.tone || "Calm, executive, and clear"}. Language: ${input.personality?.language || "English"}.`,
      "",
      "USER CONTEXT:",
      input.contextSummary || "No user context available.",
      "",
      "RELEVANT MEMORIES:",
      memoryLines || "None.",
      "",
      "Deliver a complete, ready-to-use Morning Briefing result (clear summary, concrete deliverable, and recommended next actions). Do not invent facts or personal metrics.",
    ].join("\n");

    const response = await ai.models.generateContent({
      model,
      contents: promptText,
    });

    const text = (response.text || "").trim();
    if (!text) {
      throw new AIProviderError("TASK_EMPTY", "Background task produced an empty response.");
    }
    return { output: text, modelUsed: model };
  }

  async triageAndDraftMessage(input: AIMessageTriageInput): Promise<AIMessageTriageOutput> {
    const { ai } = getClients();
    const model = VALID_MODELS.has(input.model) ? input.model : "gemini-4-hydrogen";

    const response = await ai.models.generateContent({
      model,
      contents: [
        `Triage this ${input.channel.toUpperCase()} message for ${input.userName || "the user"} and draft a natural, ready-to-send reply.`,
        `Assistant Tone: ${input.personality?.tone || "Polite, crisp, and helpful"}. Language: ${input.personality?.language || "English"}.`,
        `Sender: ${input.sender}`,
        input.subject ? `Subject: ${input.subject}` : "",
        `Message:\n${input.body.slice(0, 3500)}`,
      ]
        .filter(Boolean)
        .join("\n"),
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            priority: {
              type: Type.STRING,
              description: "One of: urgent, normal, low",
            },
            summary: {
              type: Type.STRING,
              description: "1-2 sentence executive summary of what the sender wants.",
            },
            suggestedReply: {
              type: Type.STRING,
              description: "A polite, concise reply ready for the user to review and send.",
            },
          },
          required: ["priority", "summary", "suggestedReply"],
        },
      },
    });

    const raw = (response.text || "{}").trim();
    try {
      const parsed = JSON.parse(raw) as Partial<AIMessageTriageOutput>;
      const priority =
        parsed.priority === "urgent" || parsed.priority === "low" ? parsed.priority : "normal";
      return {
        priority,
        summary: String(parsed.summary || "Message reviewed.").trim(),
        suggestedReply: String(parsed.suggestedReply || "").trim(),
      };
    } catch {
      return {
        priority: "normal",
        summary: "Reviewed message content.",
        suggestedReply: raw,
      };
    }
  }
}

export function getAIProvider(providerId = "gemini"): AIProvider {
  switch (providerId) {
    case "gemini":
    default:
      return new GeminiProvider();
  }
}
