import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import express from "express";
import type { NextFunction, Request, Response, Router } from "express";
import {
  CARE_SPECIALISTS,
  createVioraStore,
  DEFAULT_PROFILE,
  TODAY_METRICS_BASE,
  WEEK_METRICS_BASE,
  type ActivityEntry,
  type HealthSummary,
  type Metrics,
  type Profile,
  type VioraStore,
} from "./vioraStore.ts";

export type { Profile, HealthSummary, Metrics, ActivityEntry };

export const profile: Profile = { ...DEFAULT_PROFILE };

export const summary: HealthSummary = {
  score: 86,
  outOf: 100,
  deltaPct: 4.0,
  note: "More than +4.00% than last week.",
};

let legacyWaterGlasses = 5;

export const todayMetricsBase = TODAY_METRICS_BASE;
export const weekMetrics = WEEK_METRICS_BASE;

export function getMetricsForRange(rangeParam: unknown): Metrics {
  if (rangeParam === "week") {
    return weekMetrics;
  }
  const ratio = Math.min(1, legacyWaterGlasses / 8);
  return {
    ...todayMetricsBase,
    water: {
      glasses: legacyWaterGlasses,
      goal: 8,
      series: [0.2, 0.45, 0.35, 0.8, 0.5, 0.65, 0.4, ratio],
    },
  };
}

export function adjustWaterGlasses(delta: number): Metrics["water"] {
  const step = delta >= 0 ? 1 : -1;
  legacyWaterGlasses = Math.max(0, Math.min(12, legacyWaterGlasses + step));
  return getMetricsForRange("today").water;
}

export const cannedReplies: Record<string, string> = {
  "Why I am tired?":
    "Fatigue can have many causes, and these sample app readings cannot identify the cause. Consider rest and hydration, and contact a licensed clinician if it is new, persistent, or worsening. Seek emergency help for severe symptoms.",
  "Explain my report":
    "This account currently displays sample readings, not verified medical results. Viora's wellness score is not a clinical assessment. Please review actual test results with a qualified healthcare professional.",
  "Check a symptom":
    "I can share general health information, but I cannot diagnose. Tell me the symptom, when it started, and whether it is getting worse. For severe or life-threatening symptoms, seek emergency medical help now.",
};

export const fallbackReply =
  "I can share general health information, but I cannot diagnose or verify the sample readings in this preview. If a symptom is new, persistent, or worsening, contact a licensed clinician. Seek emergency help for severe symptoms.";

export function validateChatMessage(
  raw: unknown,
): { ok: true; message: string } | { ok: false; error: string } {
  const message = typeof raw === "string" ? raw.trim() : "";
  if (!message || message.length > 2000) {
    return { ok: false, error: "message is required (1-2000 chars)" };
  }
  return { ok: true, message };
}

export function resolveChatReply(message: string): string {
  if (cannedReplies[message]) return cannedReplies[message];
  const lower = message.toLowerCase();
  if (lower.includes("sleep") || lower.includes("tired")) {
    return `The preview shows ${todayMetricsBase.sleep.hours}h ${todayMetricsBase.sleep.minutes}m of sleep, but this may be sample data and cannot explain fatigue on its own. If tiredness persists or worsens, speak with a licensed clinician.`;
  }
  if (lower.includes("water") || lower.includes("hydrat")) {
    return `The preview logs ${legacyWaterGlasses}/8 glasses today. Hydration needs vary with activity, climate, and health; this generic target is not a medical recommendation.`;
  }
  if (lower.includes("heart") || lower.includes("bpm") || lower.includes("pulse")) {
    return `The sample dashboard shows ${todayMetricsBase.heartRate.value} bpm (resting sample ${todayMetricsBase.heartRate.resting} bpm). A single reading cannot establish whether your heart is healthy; seek medical advice if you have symptoms or concerns.`;
  }
  if (lower.includes("doctor") || lower.includes("match") || lower.includes("care")) {
    return "The provider catalogue in this preview contains sample profiles only. No real Rwanda clinicians or clinic schedules are connected yet. Please contact a verified clinic directly for care.";
  }
  return fallbackReply;
}

export function createConversationId(existing?: unknown): string {
  if (typeof existing === "string" && existing.trim()) {
    return existing.trim();
  }
  return "conv-" + Date.now().toString(36);
}

const VALID_CATEGORIES = new Set<ActivityEntry["category"]>([
  "Steps",
  "Heart Rate",
  "Sleep",
  "Hydration",
]);

function buildSystemInstruction(store: VioraStore): string {
  const p = store.getProfile();
  const s = store.getSummary();
  const today = store.getMetrics("today");
  const recent = store.listActivities("All", "").slice(0, 4);
  const bookings = store.listBookings().slice(0, 3);

  return [
    `You are Viora AI, a health-information and care-navigation assistant for people in Rwanda. The account display name is ${p.name}; do not assume it is a verified legal identity.`,
    "Reply in the language the user uses: Kinyarwanda, English, or French. If the language is unclear, ask which they prefer. Keep answers warm, clear, practical, and concise.",
    "You are not a doctor and must not diagnose, prescribe, recommend starting/stopping prescription medicines, or claim that a symptom is harmless. Explain uncertainty and encourage assessment by a licensed clinician for new, worsening, persistent, or concerning symptoms.",
    "URGENT SAFETY: If the user describes possible life-threatening symptoms (such as severe difficulty breathing, chest pain, stroke signs, severe bleeding, loss of consciousness, a seizure, severe allergic reaction, or immediate risk of self-harm), tell them to seek emergency medical help now or go to the nearest emergency department. Do not delay urgent care with follow-up questions or chatbot advice.",
    "For medication questions, provide only general information and direct the user to a licensed clinician or pharmacist for personal advice. Never invent a dose, interaction check, diagnosis, clinical guideline, hospital, doctor, emergency number, price, or appointment availability.",
    "The app's built-in sample specialists and appointment slots are demonstration content, not verified Rwanda providers or real availability. Never tell users they have booked a real clinician or that a listed clinician is practicing in Rwanda. Explain that provider booking must be confirmed by the clinic until verified provider integrations are connected.",
    "The metrics below are app-recorded values and may be demonstration/sample data. Do not describe them as medically verified, diagnose from them, or imply that the app's health score is a clinical assessment. If asked, explain that wearable/device readings can be inaccurate.",
    "Protect privacy: do not ask users to share national ID numbers, passwords, payment details, or unnecessary identifying information. Ask only for the minimum health context needed to answer.",
    `App profile date label: ${p.dateLabel}`,
    `- App health score: ${s.score}/${s.outOf} (${s.note}) — informational only, not a clinical score.`,
    `- Steps recorded today: ${today.steps.value.toLocaleString("en-US")} / ${today.steps.goal.toLocaleString("en-US")}`,
    `- Heart rate recorded: ${today.heartRate.value} ${today.heartRate.unit} (resting value ${today.heartRate.resting} bpm)`,
    `- Sleep recorded: ${today.sleep.hours}h ${today.sleep.minutes}m (app goal ${today.sleep.goalHours}h)`,
    `- Water intake logged: ${today.water.glasses}/${today.water.goal} glasses`,
    `- Recent app logs: ${recent.map((a) => `${a.title}: ${a.reading}`).join("; ")}`,
    bookings.length > 0
      ? `- Demo booking records in this account: ${bookings.map((b) => `${b.specialistName} (${b.status})`).join(", ")}`
      : `- Sample specialist catalogue (not verified providers): ${CARE_SPECIALISTS.map((d) => `${d.name} - ${d.specialty}`).join("; ")}`,
  ].join("\n");
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function sleepMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTransientHighDemandError(err: unknown): boolean {
  const text = err instanceof Error ? err.message : String(err ?? "");
  return /503|429|UNAVAILABLE|RESOURCE_EXHAUSTED|high demand|overloaded/i.test(text);
}

export function formatGeminiError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err ?? "");
  if (/API_KEY_INVALID|400|PERMISSION_DENIED|403/i.test(raw)) {
    return "Viora AI could not verify the Gemini API key. Please check Settings > Secrets.";
  }
  if (/503|UNAVAILABLE|high demand/i.test(raw)) {
    return "Viora AI is experiencing temporary high demand. Please tap Retry in a moment.";
  }
  if (/429|RESOURCE_EXHAUSTED/i.test(raw)) {
    return "Viora AI rate limit reached. Please tap Retry in a few seconds.";
  }
  try {
    const parsed = JSON.parse(raw) as { error?: { message?: string } | string; message?: string };
    if (typeof parsed.error === "string") return parsed.error;
    if (parsed.error && typeof parsed.error === "object" && typeof parsed.error.message === "string") {
      return parsed.error.message;
    }
    if (typeof parsed.message === "string") return parsed.message;
  } catch {
    // Plain string message
  }
  return raw.length > 160 ? `${raw.slice(0, 157)}...` : raw || "Failed to reach Viora AI service.";
}

async function openGeminiStreamWithRetry(
  ai: GoogleGenAI,
  contents: Array<{ role: "user" | "model"; parts: Array<{ text: string }> }>,
  systemInstruction: string,
) {
  const attempts: Array<{ model: string; delayMs: number }> = [
    { model: "gemini-4-hydrogen", delayMs: 0 },
    { model: "gemini-4-hydrogen", delayMs: 450 },
    { model: "gemini-3.5-flash-lite", delayMs: 600 },
  ];

  let lastErr: unknown;
  for (const attempt of attempts) {
    if (attempt.delayMs > 0) await sleepMs(attempt.delayMs);
    try {
      const config =
        attempt.model === "gemini-3.5-flash-lite"
          ? { systemInstruction }
          : {
              systemInstruction,
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            };
      return await ai.models.generateContentStream({
        model: attempt.model,
        contents,
        config,
      });
    } catch (err) {
      lastErr = err;
      if (!isTransientHighDemandError(err)) {
        throw err;
      }
    }
  }
  throw lastErr;
}

export interface VioraRouterOptions {
  store?: VioraStore;
  useGemini?: boolean;
}

export function createVioraApiRouter(options: VioraRouterOptions = {}): Router {
  const store = options.store ?? createVioraStore();
  const useGemini = options.useGemini ?? true;
  const router = express.Router();

  router.use(express.json({ limit: "100kb" }));

  router.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (err instanceof SyntaxError) {
      res.status(400).json({ error: "Invalid JSON" });
      return;
    }
    next(err);
  });

  router.get("/health", (_req, res) => {
    res.json({
      status: "ok",
      geminiConfigured: useGemini ? Boolean(process.env.GEMINI_API_KEY?.trim()) : false,
    });
  });

  router.get("/profile", (_req, res) => {
    res.json(store.getProfile());
  });

  router.patch("/profile", (req, res) => {
    const body = (req.body && typeof req.body === "object" ? req.body : {}) as Record<string, unknown>;
    const updated = store.updateProfile({
      name: typeof body.name === "string" ? body.name : undefined,
      plan: typeof body.plan === "string" ? body.plan : undefined,
    });
    res.json(updated);
  });

  router.get("/health/summary", (_req, res) => {
    res.json(store.getSummary());
  });

  router.get("/health/metrics", (req, res) => {
    res.json(store.getMetrics(req.query.range));
  });

  router.post("/health/water", (req, res) => {
    const body = (req.body && typeof req.body === "object" ? req.body : {}) as Record<string, unknown>;
    const delta = typeof body.delta === "number" ? body.delta : 1;
    res.json(store.adjustWater(delta));
  });

  router.get("/activity", (req, res) => {
    const category = typeof req.query.category === "string" ? req.query.category : "All";
    const query = typeof req.query.q === "string" ? req.query.q : "";
    res.json({ entries: store.listActivities(category, query) });
  });

  router.post("/activity", (req, res) => {
    const body = (req.body && typeof req.body === "object" ? req.body : {}) as Record<string, unknown>;
    const category = typeof body.category === "string" ? (body.category as ActivityEntry["category"]) : undefined;
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const reading = typeof body.reading === "string" ? body.reading.trim() : "";
    const detail = typeof body.detail === "string" ? body.detail.trim() : undefined;
    const numericValue = typeof body.numericValue === "number" ? body.numericValue : undefined;

    if (!category || !VALID_CATEGORIES.has(category)) {
      res.status(400).json({ error: "category must be Steps, Heart Rate, Sleep, or Hydration" });
      return;
    }
    if (!title || title.length > 120) {
      res.status(400).json({ error: "title is required (1-120 chars)" });
      return;
    }
    if (!reading || reading.length > 60) {
      res.status(400).json({ error: "reading is required (1-60 chars)" });
      return;
    }

    const result = store.addActivity({ category, title, reading, detail, numericValue });
    res.status(201).json(result);
  });

  router.get("/care/specialists", (_req, res) => {
    res.json({ specialists: store.listSpecialists() });
  });

  router.get("/care/bookings", (_req, res) => {
    res.json({ bookings: store.listBookings() });
  });

  router.post("/care/bookings", (req, res) => {
    const body = (req.body && typeof req.body === "object" ? req.body : {}) as Record<string, unknown>;
    const specialistId = typeof body.specialistId === "string" ? body.specialistId.trim() : "";
    const reason = typeof body.reason === "string" ? body.reason.trim() : "";
    const slotId = typeof body.slotId === "string" ? body.slotId.trim() : undefined;
    const rawConsult = typeof body.consultType === "string" ? body.consultType.trim() : "Video Visit";
    const consultType =
      rawConsult === "In-Person" || rawConsult === "Messaging" || rawConsult === "Video Visit"
        ? rawConsult
        : "Video Visit";
    const includeReport = body.includeReport !== false;

    if (!specialistId) {
      res.status(400).json({ error: "specialistId is required" });
      return;
    }
    if (!reason || reason.length > 400) {
      res.status(400).json({ error: "reason is required (1-400 chars)" });
      return;
    }

    const result = store.createBooking({
      specialistId,
      consultType,
      slotId,
      reason,
      includeReport,
    });
    if (result.error || !result.booking) {
      res.status(result.statusCode ?? 400).json({ error: result.error ?? "Booking failed" });
      return;
    }
    res.status(201).json({
      booking: result.booking,
      specialists: store.listSpecialists(),
    });
  });

  router.patch("/care/bookings/:id", (req, res) => {
    const body = (req.body && typeof req.body === "object" ? req.body : {}) as Record<string, unknown>;
    const slotId = typeof body.slotId === "string" ? body.slotId.trim() : "";
    if (!slotId) {
      res.status(400).json({ error: "slotId is required" });
      return;
    }
    const result = store.rescheduleBooking(req.params.id, slotId);
    if (result.error || !result.booking) {
      res.status(result.statusCode ?? 400).json({ error: result.error ?? "Update failed" });
      return;
    }
    res.json({
      booking: result.booking,
      specialists: store.listSpecialists(),
    });
  });

  router.delete("/care/bookings/:id", (req, res) => {
    const cancelled = store.cancelBooking(req.params.id);
    if (!cancelled) {
      res.status(404).json({ error: "Booking not found" });
      return;
    }
    res.json({
      booking: cancelled,
      specialists: store.listSpecialists(),
    });
  });

  router.get("/chat/history", (req, res) => {
    const conversationId = createConversationId(req.query.conversationId ?? "conv-default");
    res.json({
      conversationId,
      messages: store.getChatHistory(conversationId),
    });
  });

  router.delete("/chat/history", (req, res) => {
    const conversationId = createConversationId(req.query.conversationId ?? "conv-default");
    store.clearChatHistory(conversationId);
    res.json({ ok: true, conversationId });
  });

  router.post("/chat/messages", async (req, res) => {
    const body = (req.body && typeof req.body === "object" ? req.body : {}) as Record<string, unknown>;
    const validation = validateChatMessage(body.message);
    if (!validation.ok) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const conversationId = createConversationId(body.conversationId);
    const userMessage = validation.message;

    if (!useGemini) {
      const reply = resolveChatReply(userMessage);
      res.writeHead(200, {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      });

      const words = reply.split(" ");
      let i = 0;
      let closed = false;

      const timer = setInterval(() => {
        if (closed) {
          clearInterval(timer);
          return;
        }
        if (i < words.length) {
          const text = (i ? " " : "") + words[i++];
          res.write(`data: ${JSON.stringify({ type: "token", text })}\n\n`);
        } else {
          store.appendChatTurn(conversationId, userMessage, reply);
          res.write(`data: ${JSON.stringify({ type: "done", conversationId, source: "local" })}\n\n`);
          clearInterval(timer);
          res.end();
        }
      }, 20);

      res.on("close", () => {
        closed = true;
        clearInterval(timer);
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: "Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.",
      });
      return;
    }

    const history = store.getChatHistory(conversationId);
    const contents = [
      ...history.map((m) => ({
        role: m.role,
        parts: [{ text: m.text }],
      })),
      {
        role: "user" as const,
        parts: [{ text: userMessage }],
      },
    ];

    let closed = false;
    res.on("close", () => {
      closed = true;
    });

    try {
      const stream = await openGeminiStreamWithRetry(
        ai,
        contents,
        buildSystemInstruction(store),
      );

      res.writeHead(200, {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      });

      let fullReply = "";
      for await (const chunk of stream) {
        if (closed) break;
        const text = chunk.text;
        if (text) {
          fullReply += text;
          res.write(`data: ${JSON.stringify({ type: "token", text })}\n\n`);
        }
      }

      if (!closed) {
        if (fullReply.trim()) {
          store.appendChatTurn(conversationId, userMessage, fullReply.trim());
        }
        res.write(`data: ${JSON.stringify({ type: "done", conversationId, source: "gemini" })}\n\n`);
        res.end();
      }
    } catch (err) {
      const message = formatGeminiError(err);
      if (!res.headersSent) {
        res.status(502).json({ error: message });
        return;
      }
      if (!closed) {
        res.write(`data: ${JSON.stringify({ type: "error", error: message })}\n\n`);
        res.end();
      }
    }
  });

  router.use((_req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  return router;
}
