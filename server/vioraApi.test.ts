import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import express from "express";
import {
  adjustWaterGlasses,
  cannedReplies,
  createConversationId,
  createVioraApiRouter,
  fallbackReply,
  getMetricsForRange,
  profile,
  resolveChatReply,
  summary,
  validateChatMessage,
} from "./vioraApi.ts";
import { createVioraStore } from "./vioraStore.ts";

test("validateChatMessage accepts trimmed non-empty strings up to 2000 chars", () => {
  assert.deepEqual(validateChatMessage("  Why I am tired?  "), {
    ok: true,
    message: "Why I am tired?",
  });
  assert.equal(validateChatMessage("").ok, false);
  assert.equal(validateChatMessage("   ").ok, false);
  assert.equal(validateChatMessage(null).ok, false);
  assert.equal(validateChatMessage("a".repeat(2001)).ok, false);
});

test("resolveChatReply returns canned replies for quick prompts and contextual/fallback replies", () => {
  assert.equal(resolveChatReply("Why I am tired?"), cannedReplies["Why I am tired?"]);
  assert.equal(resolveChatReply("Explain my report"), cannedReplies["Explain my report"]);
  assert.equal(resolveChatReply("Check a symptom"), cannedReplies["Check a symptom"]);
  assert.match(resolveChatReply("How is my heart rate?"), /72 bpm/);
  assert.equal(resolveChatReply("Something completely unrelated"), fallbackReply);
});

test("createConversationId preserves existing id or generates one", () => {
  assert.equal(createConversationId("conv-abc"), "conv-abc");
  assert.match(createConversationId(null), /^conv-/);
});

test("getMetricsForRange returns today and week ranges and adjustWaterGlasses clamps bounds", () => {
  const today = getMetricsForRange("today");
  assert.equal(today.range, "today");
  assert.equal(today.steps.value, 6824);

  const week = getMetricsForRange("week");
  assert.equal(week.range, "week");
  assert.equal(week.steps.value, 52410);

  const afterAdd = adjustWaterGlasses(1);
  assert.equal(afterAdd.glasses, 6);
  const afterSub = adjustWaterGlasses(-1);
  assert.equal(afterSub.glasses, 5);
});

test("Viora API router serves metrics, activity logging, care bookings, history, and SSE chat", async () => {
  const app = express();
  const store = createVioraStore({ memoryOnly: true });
  app.use("/api/v1", createVioraApiRouter({ store, useGemini: false }));
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));

  try {
    const addr = server.address();
    if (!addr || typeof addr === "string") throw new Error("Unexpected server address");
    const base = `http://127.0.0.1:${addr.port}/api/v1`;

    const healthRes = await fetch(`${base}/health`);
    assert.equal(healthRes.status, 200);
    assert.deepEqual(await healthRes.json(), { status: "ok", geminiConfigured: false });

    const profileRes = await fetch(`${base}/profile`);
    assert.deepEqual(await profileRes.json(), profile);

    const summaryRes = await fetch(`${base}/health/summary`);
    assert.deepEqual(await summaryRes.json(), summary);

    const weekRes = await fetch(`${base}/health/metrics?range=week`);
    const weekJson = (await weekRes.json()) as { range: string; steps: { value: number } };
    assert.equal(weekJson.range, "week");
    assert.equal(weekJson.steps.value, 52410);

    const waterRes = await fetch(`${base}/health/water`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ delta: 1 }),
    });
    const waterJson = (await waterRes.json()) as { glasses: number };
    assert.equal(waterJson.glasses, 6);

    const addActRes = await fetch(`${base}/activity`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        category: "Steps",
        title: "Evening Walk",
        reading: "1,200 steps",
        numericValue: 1200,
      }),
    });
    assert.equal(addActRes.status, 201);
    const addActJson = (await addActRes.json()) as {
      entry: { title: string };
      metrics: { steps: { value: number } };
    };
    assert.equal(addActJson.entry.title, "Evening Walk");
    assert.equal(addActJson.metrics.steps.value, 8024);

    const bookRes = await fetch(`${base}/care/bookings`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        specialistId: "doc-2",
        consultType: "Video Visit",
        slotId: "slot-doc2-1",
        reason: "Weekly report follow-up",
        includeReport: true,
      }),
    });
    assert.equal(bookRes.status, 201);
    const bookJson = (await bookRes.json()) as {
      booking: { id: string; specialistName: string; status: string; slotLabel: string; consultType: string };
    };
    assert.equal(bookJson.booking.specialistName, "Dr. Marcus Chen, MD");
    assert.equal(bookJson.booking.status, "Confirmed");
    assert.equal(bookJson.booking.consultType, "Video Visit");
    assert.equal(bookJson.booking.slotLabel, "Today · 2:30 PM");

    const dupRes = await fetch(`${base}/care/bookings`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        specialistId: "doc-2",
        consultType: "Video Visit",
        slotId: "slot-doc2-1",
        reason: "Duplicate attempt",
      }),
    });
    assert.equal(dupRes.status, 409);

    const cancelRes = await fetch(`${base}/care/bookings/${bookJson.booking.id}`, {
      method: "DELETE",
    });
    assert.equal(cancelRes.status, 200);
    const cancelJson = (await cancelRes.json()) as { booking: { status: string } };
    assert.equal(cancelJson.booking.status, "Cancelled");

    const chatRes = await fetch(`${base}/chat/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "Explain my report", conversationId: "conv-test" }),
    });
    assert.equal(chatRes.status, 200);
    const sseText = await chatRes.text();
    const events = sseText
      .split("\n")
      .filter((l) => l.startsWith("data:"))
      .map((l) => JSON.parse(l.slice(5).trim()));

    const fullText = events
      .filter((e) => e.type === "token")
      .map((e) => e.text)
      .join("");
    const doneEvent = events.find((e) => e.type === "done");
    assert.equal(fullText, cannedReplies["Explain my report"]);
    assert.equal(doneEvent?.conversationId, "conv-test");

    const historyRes = await fetch(`${base}/chat/history?conversationId=conv-test`);
    const historyJson = (await historyRes.json()) as { messages: Array<{ role: string; text: string }> };
    assert.equal(historyJson.messages.length, 2);
    assert.equal(historyJson.messages[0].role, "user");
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
