import "dotenv/config";
import express from "express";
import fs from "fs";
import http from "http";
import path from "path";
import { fileURLToPath } from "url";
import { AIProviderError, getAIProvider } from "./src/server/aiProvider.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let ttsCooldownUntil = 0;

function isRateLimitError(err: unknown): boolean {
  const anyErr = err as { status?: number; code?: number; message?: string } | null;
  if (!anyErr) return false;
  if (anyErr.status === 429 || anyErr.code === 429) return true;
  const msg = String(anyErr.message || "");
  return (
    msg.includes('"code":429') ||
    msg.includes("RESOURCE_EXHAUSTED") ||
    msg.includes("exceeded your current quota")
  );
}

function parseRetryDelayMs(err: unknown): number {
  const msg = err instanceof Error ? err.message : String(err || "");
  const match = msg.match(/"retryDelay"\s*:\s*"(\d+)s"/i);
  if (match && match[1]) {
    return Math.max(10_000, Number(match[1]) * 1000);
  }
  if (msg.includes("PerDay")) {
    return 60 * 60 * 1000;
  }
  return 60 * 1000;
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: "25mb" }));

  // AI provider status check (never exposes secrets)
  app.get("/api/ai/status", (req, res) => {
    const providerId = typeof req.query.provider === "string" ? req.query.provider : "gemini";
    const provider = getAIProvider(providerId);
    res.json(provider.getStatus());
  });

  // Main conversational intelligence + tool calling endpoint
  app.post("/api/ai/chat", async (req, res) => {
    try {
      const {
        providerId = "gemini",
        message,
        history = [],
        personality,
        model = "gemini-4-hydrogen",
        memories = [],
        ragChunks = [],
        contextSummary = "",
        attachment,
      } = req.body || {};

      if (!message && !attachment) {
        res.status(400).json({ error: "INVALID_REQUEST", message: "Message or attachment is required." });
        return;
      }

      const provider = getAIProvider(providerId);
      const status = provider.getStatus();
      if (!status.configured) {
        res.status(503).json({ error: "AI_UNCONFIGURED", message: status.message });
        return;
      }

      const result = await provider.chat({
        message: String(message || ""),
        history,
        personality,
        model,
        memories,
        ragChunks,
        contextSummary,
        attachment,
      });

      res.json(result);
    } catch (err: unknown) {
      if (isRateLimitError(err)) {
        res.status(429).json({
          error: "RATE_LIMIT",
          message: "Gemini API rate limit reached. Please wait a few seconds and retry.",
        });
        return;
      }
      console.error("AI chat error:", err);
      if (err instanceof AIProviderError) {
        const httpStatus = err.code === "AI_UNCONFIGURED" ? 503 : 500;
        res.status(httpStatus).json({ error: err.code, message: err.message });
        return;
      }
      const msg = err instanceof Error ? err.message : "Failed to reach Gemini API.";
      res.status(500).json({ error: "AI_UPSTREAM_ERROR", message: msg });
    }
  });

  // Data-grounded Daily Insights generation
  app.post("/api/ai/insights", async (req, res) => {
    try {
      const { providerId = "gemini", summaryPayload, personality, model = "gemini-4-hydrogen" } = req.body || {};
      const provider = getAIProvider(providerId);
      const status = provider.getStatus();
      if (!status.configured) {
        res.status(503).json({ error: "AI_UNCONFIGURED", message: status.message });
        return;
      }
      const insights = await provider.generateInsights(String(summaryPayload || ""), personality, model);
      res.json({ insights });
    } catch (err: unknown) {
      console.error("Insights generation error:", err);
      const msg = err instanceof Error ? err.message : "Failed to generate insights.";
      res.status(500).json({ error: "INSIGHTS_ERROR", message: msg });
    }
  });

  // Knowledge Hub multimodal document extraction (PDF, images)
  app.post("/api/knowledge/extract", async (req, res) => {
    try {
      const { base64Data, mimeType, fileName } = req.body || {};
      if (!base64Data || !fileName) {
        res.status(400).json({ error: "INVALID_REQUEST", message: "Document payload is required." });
        return;
      }
      const provider = getAIProvider("gemini");
      const status = provider.getStatus();
      if (!status.configured) {
        res.status(503).json({ error: "AI_UNCONFIGURED", message: status.message });
        return;
      }
      const extractedText = await provider.extractDocument(base64Data, mimeType, fileName);
      res.json({ text: extractedText });
    } catch (err: unknown) {
      console.error("Document extraction error:", err);
      const msg = err instanceof Error ? err.message : "Failed to extract document text.";
      res.status(500).json({ error: "EXTRACTION_ERROR", message: msg });
    }
  });

  // Gemini 3.8 TTS synthesis endpoint (gracefully signals device fallback on quota exhaustion)
  app.post("/api/ai/tts", async (req, res) => {
    try {
      const { text, voiceName = "Charon", style = "Calm, intelligent assistant" } = req.body || {};
      if (!text) {
        res.status(400).json({ error: "INVALID_REQUEST", message: "Text is required." });
        return;
      }
      if (Date.now() < ttsCooldownUntil) {
        const retryAfterSeconds = Math.max(1, Math.ceil((ttsCooldownUntil - Date.now()) / 1000));
        res.json({ fallback: true, reason: "TTS_QUOTA_COOLDOWN", retryAfterSeconds });
        return;
      }
      const provider = getAIProvider("gemini");
      const status = provider.getStatus();
      if (!status.configured) {
        res.json({ fallback: true, reason: "AI_UNCONFIGURED" });
        return;
      }
      const audioBase64 = await provider.synthesizeSpeech(String(text), String(voiceName), String(style));
      res.json({ audioBase64, mimeType: "audio/wav" });
    } catch (err: unknown) {
      if (isRateLimitError(err)) {
        const delayMs = parseRetryDelayMs(err);
        ttsCooldownUntil = Date.now() + delayMs;
        const retryAfterSeconds = Math.max(1, Math.ceil(delayMs / 1000));
        console.warn(`TTS quota exhausted; using local speech fallback for ${retryAfterSeconds}s.`);
        res.json({ fallback: true, reason: "TTS_QUOTA_EXCEEDED", retryAfterSeconds });
        return;
      }
      const msg = err instanceof Error ? err.message : "TTS synthesis failed.";
      console.warn("TTS unavailable, falling back to device speech:", msg);
      res.json({ fallback: true, reason: "TTS_UNAVAILABLE" });
    }
  });

  // Autonomous background / overnight task execution endpoint
  app.post("/api/ai/background-task", async (req, res) => {
    try {
      const {
        providerId = "gemini",
        title,
        prompt,
        category = "research",
        personality,
        model = "gemini-4-hydrogen",
        memories = [],
        contextSummary = "",
      } = req.body || {};

      if (!title || !prompt) {
        res.status(400).json({ error: "INVALID_REQUEST", message: "Task title and prompt are required." });
        return;
      }

      const provider = getAIProvider(providerId);
      const status = provider.getStatus();
      if (!status.configured) {
        res.status(503).json({ error: "AI_UNCONFIGURED", message: status.message });
        return;
      }

      const result = await provider.completeBackgroundTask({
        title: String(title),
        prompt: String(prompt),
        category,
        personality,
        model,
        memories,
        contextSummary,
      });
      res.json(result);
    } catch (err: unknown) {
      console.error("Background task error:", err);
      const msg = err instanceof Error ? err.message : "Background task execution failed.";
      res.status(500).json({ error: "BACKGROUND_TASK_ERROR", message: msg });
    }
  });

  // Gmail & WhatsApp message triage + reply drafting endpoint
  app.post("/api/ai/triage-message", async (req, res) => {
    try {
      const {
        providerId = "gemini",
        channel = "gmail",
        sender = "Unknown",
        subject,
        body,
        personality,
        model = "gemini-4-hydrogen",
        userName = "Explorer",
      } = req.body || {};

      if (!body) {
        res.status(400).json({ error: "INVALID_REQUEST", message: "Message body is required." });
        return;
      }

      const provider = getAIProvider(providerId);
      const status = provider.getStatus();
      if (!status.configured) {
        res.status(503).json({ error: "AI_UNCONFIGURED", message: status.message });
        return;
      }

      const result = await provider.triageAndDraftMessage({
        channel,
        sender: String(sender),
        subject: subject ? String(subject) : undefined,
        body: String(body),
        personality,
        model,
        userName: String(userName),
      });
      res.json(result);
    } catch (err: unknown) {
      console.error("Message triage error:", err);
      const msg = err instanceof Error ? err.message : "Message triage failed.";
      res.status(500).json({ error: "TRIAGE_ERROR", message: msg });
    }
  });

  // Vite dev middleware or static dist serving
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const hmrDisabled = process.env.DISABLE_HMR === "true";
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        port: PORT,
        ws: hmrDisabled ? false : { server: httpServer },
        hmr: hmrDisabled ? false : { server: httpServer },
      },
      appType: "spa",
    });
    if (hmrDisabled) {
      app.get("/@vite/client", async (_req, res, next) => {
        try {
          const transformed = await vite.transformRequest("/@vite/client");
          if (!transformed) return next();
          const code = transformed.code
            .replace(
              "transport.connect(createHMRHandler(handleMessage));",
              "/* HMR disabled: WebSocket connection skipped */"
            )
            .replace(
              'else throw new SendBeforeConnectError("send was called before connect");',
              "else return;"
            );
          res.type("application/javascript").send(code);
        } catch (err) {
          next(err);
        }
      });
    }
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      const indexFile = path.join(distDir, "index.html");
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send("Build artifacts not found.");
      }
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`MyLife AI server listening on http://localhost:${PORT}`);
  });
}

startServer();
