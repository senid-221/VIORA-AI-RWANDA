import { firebaseAuth } from "./firebase";
import type {
  ActivityEntry,
  CareBooking,
  CareSpecialist,
  HealthSummary,
  MetricRange,
  Metrics,
  Profile,
} from "./types";

const API_BASE = "/api/v1";

async function request<T>(
  path: string,
  options: {
    method?: "GET" | "POST" | "PATCH" | "DELETE";
    body?: unknown;
    timeoutMs?: number;
    retries?: number;
  } = {},
): Promise<T> {
  const { method = "GET", body, timeoutMs = 8000, retries = 1 } = options;
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const token = await firebaseAuth?.currentUser?.getIdToken();
      if (!token) throw new Error("Please sign in again to access your health information.");
      const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
      if (body !== undefined) headers["Content-Type"] = "application/json";
      const res = await fetch(API_BASE + path, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: ctrl.signal,
      });
      if (!res.ok) {
        let message = `API ${res.status}`;
        try {
          const json = (await res.json()) as { error?: string };
          if (json?.error) message = json.error;
        } catch {
          // Use status fallback
        }
        throw new Error(message);
      }
      return (await res.json()) as T;
    } catch (err) {
      lastErr = err;
      if (method !== "GET" || attempt === retries) break;
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastErr;
}

export async function detectApiMode(): Promise<{ mode: "live" | "demo"; geminiConfigured: boolean }> {
  try {
    const res = await request<{
      status: string;
      geminiConfigured?: boolean;
      authConfigured?: boolean;
    }>("/health", {
      timeoutMs: 2500,
      retries: 0,
    });
    return {
      mode: res.status === "ok" && res.authConfigured ? "live" : "demo",
      geminiConfigured: Boolean(res.geminiConfigured),
    };
  } catch {
    return { mode: "demo", geminiConfigured: false };
  }
}

export const getProfile = () => request<Profile>("/profile");
export const getHealthSummary = () => request<HealthSummary>("/health/summary");
export const getMetrics = (range: MetricRange = "today") =>
  request<Metrics>(`/health/metrics?range=${range}`);
export const updateWaterIntake = (delta: number) =>
  request<Metrics["water"]>("/health/water", { method: "POST", body: { delta }, retries: 0 });

export const getActivities = (category = "All", q = "") =>
  request<{ entries: ActivityEntry[] }>(
    `/activity?category=${encodeURIComponent(category)}&q=${encodeURIComponent(q)}`,
  );

export const createActivity = (input: {
  category: ActivityEntry["category"];
  title: string;
  reading: string;
  detail?: string;
  numericValue?: number;
}) =>
  request<{ entry: ActivityEntry; metrics: Metrics }>("/activity", {
    method: "POST",
    body: input,
    retries: 0,
  });

export const getCareSpecialists = () =>
  request<{ specialists: CareSpecialist[] }>("/care/specialists");

export const getCareBookings = () =>
  request<{ bookings: CareBooking[] }>("/care/bookings");

export const createCareBooking = (input: {
  specialistId: string;
  consultType: "Video Visit" | "In-Person" | "Messaging";
  slotId: string;
  reason: string;
  includeReport: boolean;
}) =>
  request<{ booking: CareBooking; specialists: CareSpecialist[] }>("/care/bookings", {
    method: "POST",
    body: input,
    retries: 0,
  });

export const rescheduleCareBooking = (bookingId: string, slotId: string) =>
  request<{ booking: CareBooking; specialists: CareSpecialist[] }>(
    `/care/bookings/${encodeURIComponent(bookingId)}`,
    {
      method: "PATCH",
      body: { slotId },
      retries: 0,
    },
  );

export const cancelCareBooking = (bookingId: string) =>
  request<{ booking: CareBooking; specialists: CareSpecialist[] }>(
    `/care/bookings/${encodeURIComponent(bookingId)}`,
    {
      method: "DELETE",
      retries: 0,
    },
  );

export const getChatHistory = (conversationId: string) =>
  request<{
    conversationId: string;
    messages: Array<{ role: "user" | "model"; text: string; createdAt: string }>;
  }>(`/chat/history?conversationId=${encodeURIComponent(conversationId)}`);

export const clearChatHistory = (conversationId: string) =>
  request<{ ok: boolean; conversationId: string }>(
    `/chat/history?conversationId=${encodeURIComponent(conversationId)}`,
    { method: "DELETE", retries: 0 },
  );

export async function streamVioraChat(
  message: string,
  conversationId: string | null,
  callbacks: {
    onToken: (text: string) => void;
    onDone: (evt: { conversationId?: string; source?: string }) => void;
    onError: (err: unknown) => void;
  },
): Promise<void> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 35000);
  try {
    const token = await firebaseAuth?.currentUser?.getIdToken();
    if (!token) throw new Error("Please sign in again to access your health information.");
    const res = await fetch(`${API_BASE}/chat/messages`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "text/event-stream",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ message, conversationId }),
      signal: ctrl.signal,
    });
    if (!res.ok || !res.body) {
      let errMsg = `Chat API ${res.status}`;
      try {
        const json = (await res.json()) as { error?: string };
        if (json?.error) errMsg = json.error;
      } catch {
        // Ignore parse failure
      }
      throw new Error(errMsg);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let doneData: { conversationId?: string; source?: string } | null = null;
    let streamError: string | null = null;

    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        if (!line.startsWith("data:")) continue;
        try {
          const evt = JSON.parse(line.slice(5).trim()) as {
            type?: string;
            text?: string;
            error?: string;
            conversationId?: string;
            source?: string;
          };
          if (evt.type === "token" && typeof evt.text === "string") {
            callbacks.onToken(evt.text);
          } else if (evt.type === "error" && typeof evt.error === "string") {
            streamError = evt.error;
          } else if (evt.type === "done") {
            doneData = evt;
          }
        } catch {
          // Skip malformed SSE line
        }
      }
    }
    if (streamError) {
      callbacks.onError(new Error(streamError));
      return;
    }
    callbacks.onDone(doneData ?? {});
  } catch (err) {
    callbacks.onError(err);
  } finally {
    clearTimeout(timer);
  }
}
