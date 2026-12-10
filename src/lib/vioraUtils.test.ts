import test from "node:test";
import assert from "node:assert/strict";
import {
  getAdjacentWorkspaceTab,
  paginateSlice,
  parseAppRoute,
  routePathForTab,
} from "./routes";
import {
  ACTIVITY_ENTRIES,
  buildBarRects,
  buildLinePoints,
  filterActivityEntries,
  parseSseLines,
} from "./vioraUtils";

test("buildBarRects computes bounded bar coordinates inside viewBox", () => {
  const rects = buildBarRects([0, 0.5, 1]);
  assert.equal(rects.length, 3);
  assert.equal(rects[0].height, 4);
  assert.equal(rects[2].height, 32);
  assert.ok(rects.every((r) => r.x >= 0 && r.y >= 0 && r.width > 0));
});

test("buildLinePoints generates valid SVG path and milestone dots", () => {
  const { path, dots } = buildLinePoints([0.2, 0.5, 0.8, 0.4, 0.9, 0.3, 0.6, 0.7]);
  assert.ok(path.startsWith("M4 "));
  assert.equal(dots.length, 3);
});

test("filterActivityEntries filters by category and search query", () => {
  const sleepOnly = filterActivityEntries(ACTIVITY_ENTRIES, "", "Sleep");
  assert.equal(sleepOnly.length, 1);
  assert.equal(sleepOnly[0].category, "Sleep");

  const searchHydration = filterActivityEntries(ACTIVITY_ENTRIES, "glasses", "All");
  assert.equal(searchHydration.length, 1);
  assert.equal(searchHydration[0].category, "Hydration");
});

test("parseSseLines extracts token and done events safely", () => {
  const events = parseSseLines([
    'data: {"type":"token","text":"Hello"}',
    "not-data-line",
    "data: {broken-json",
    'data: {"type":"done","conversationId":"conv-1"}',
  ]);
  assert.deepEqual(events, [
    { type: "token", text: "Hello" },
    { type: "done", conversationId: "conv-1" },
  ]);
});

test("routes helper parses paths, autostart, adjacent back/next steps, and pagination slices", () => {
  assert.equal(parseAppRoute("/"), "onboarding");
  assert.equal(parseAppRoute("/", "?autostart=1"), "home");
  assert.equal(parseAppRoute("/stats"), "stats");
  assert.equal(parseAppRoute("/activity"), "activity");
  assert.equal(parseAppRoute("/care"), "care");
  assert.equal(parseAppRoute("/assistant"), "assistant");
  assert.equal(routePathForTab("care"), "/care");

  assert.equal(getAdjacentWorkspaceTab("home", "prev"), "onboarding");
  assert.equal(getAdjacentWorkspaceTab("home", "next"), "stats");
  assert.equal(getAdjacentWorkspaceTab("stats", "prev"), "home");
  assert.equal(getAdjacentWorkspaceTab("assistant", "next"), null);

  const page1 = paginateSlice(["a", "b", "c", "d", "e"], 0, 2);
  assert.deepEqual(page1, { items: ["a", "b"], page: 0, totalPages: 3 });
  const pageClamped = paginateSlice(["a", "b", "c"], 99, 2);
  assert.deepEqual(pageClamped, { items: ["c"], page: 1, totalPages: 2 });
});
