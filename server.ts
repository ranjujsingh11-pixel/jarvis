import "dotenv/config";
import express from "express";
import fs from "fs";
import http from "http";
import path from "path";
import { fileURLToPath } from "url";
import { AIProviderError, getAIProvider } from "./src/server/aiProvider.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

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

  // Gemini 3.8 TTS synthesis endpoint
  app.post("/api/ai/tts", async (req, res) => {
    try {
      const { text, voiceName = "Charon", style = "Calm, intelligent assistant" } = req.body || {};
      if (!text) {
        res.status(400).json({ error: "INVALID_REQUEST", message: "Text is required." });
        return;
      }
      const provider = getAIProvider("gemini");
      const status = provider.getStatus();
      if (!status.configured) {
        res.status(503).json({ error: "AI_UNCONFIGURED", message: status.message });
        return;
      }
      const audioBase64 = await provider.synthesizeSpeech(String(text), String(voiceName), String(style));
      res.json({ audioBase64, mimeType: "audio/wav" });
    } catch (err: unknown) {
      console.error("TTS error:", err);
      const msg = err instanceof Error ? err.message : "TTS synthesis failed.";
      res.status(500).json({ error: "TTS_ERROR", message: msg });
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
          const code = transformed.code.replace(
            "transport.connect(createHMRHandler(handleMessage));",
            "/* HMR disabled: WebSocket connection skipped */"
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
