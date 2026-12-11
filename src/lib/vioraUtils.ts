import type { ActivityEntry, CareSpecialist, HealthSummary, MetricRange, Metrics, Profile } from "./types";

export const DEMO_PROFILE: Profile = {
  name: "David Peterson",
  avatarUrl: "/assets/avatar.jpg",
  plan: "Pro",
  dateLabel: "Mon, Sep 14",
};

export const DEMO_SUMMARY: HealthSummary = {
  score: 86,
  outOf: 100,
  deltaPct: 4.0,
  note: "More than +4.00% than last week.",
};

export const DEMO_METRICS: Record<MetricRange, Metrics> = {
  today: {
    range: "today",
    steps: {
      value: 6824,
      goal: 10000,
      series: [0.5, 0.75, 0.38, 0.88, 0.56, 0.31, 0.69, 1.0, 0.47, 0.78, 0.34, 0.63],
    },
    heartRate: {
      value: 72,
      unit: "bpm",
      resting: 64,
      series: [0.3, 0.3, 0.55, 0.15, 0.95, 0.1, 0.6, 0.3, 0.3, 0.5, 0.2, 0.85, 0.25, 0.5, 0.3],
    },
    sleep: {
      hours: 7,
      minutes: 42,
      goalHours: 8,
      series: [0.69, 0.44, 0.94, 0.56, 0.31, 0.81, 0.5, 0.69, 0.25, 0.88, 0.53, 0.38],
    },
    water: {
      glasses: 5,
      goal: 8,
      series: [0.2, 0.45, 0.35, 0.8, 0.5, 0.65, 0.4, 0.625],
    },
  },
  week: {
    range: "week",
    steps: {
      value: 52410,
      goal: 70000,
      series: [0.72, 0.84, 0.65, 0.91, 0.78, 0.88, 0.68],
    },
    heartRate: {
      value: 70,
      unit: "bpm",
      resting: 63,
      series: [0.42, 0.38, 0.46, 0.35, 0.52, 0.41, 0.39, 0.44, 0.36, 0.48],
    },
    sleep: {
      hours: 7,
      minutes: 34,
      goalHours: 8,
      series: [0.78, 0.82, 0.68, 0.75, 0.89, 0.71, 0.77],
    },
    water: {
      glasses: 46,
      goal: 56,
      series: [0.62, 0.75, 0.88, 0.75, 1.0, 0.63, 0.63],
    },
  },
};

export const DEMO_REPLIES: Record<string, string> = {
  "Why I am tired?":
    "Fatigue can have many causes, and these sample app readings cannot identify the cause. Consider rest and hydration, and contact a licensed clinician if it is new, persistent, or worsening. Seek emergency help for severe symptoms.",
  "Explain my report":
    "This account currently displays sample readings, not verified medical results. Viora's wellness score is not a clinical assessment. Please review actual test results with a qualified healthcare professional.",
  "Check a symptom":
    "I can share general health information, but I cannot diagnose. Tell me the symptom, when it started, and whether it is getting worse. For severe or life-threatening symptoms, seek emergency medical help now.",
};

export const DEMO_FALLBACK_REPLY =
  "I can share general health information, but I cannot diagnose or verify the sample readings in this preview. If a symptom is new, persistent, or worsening, contact a licensed clinician. Seek emergency help for severe symptoms.";

export const ACTIVITY_ENTRIES: ActivityEntry[] = [
  {
    id: "act-1",
    time: "07:15 AM",
    category: "Sleep",
    title: "Overnight Sleep Recovery",
    reading: "7h 42m",
    detail: "Deep sleep 1h 48m · REM 1h 54m · 96% of 8h goal",
  },
  {
    id: "act-2",
    time: "08:30 AM",
    category: "Heart Rate",
    title: "Morning Resting Baseline",
    reading: "64 bpm",
    detail: "Steady sinus rhythm · HRV within optimal personal range",
  },
  {
    id: "act-3",
    time: "12:40 PM",
    category: "Steps",
    title: "Midday Brisk Walk",
    reading: "3,420 steps",
    detail: "2.6 km distance · Moderate aerobic pace",
  },
  {
    id: "act-4",
    time: "02:15 PM",
    category: "Hydration",
    title: "Afternoon Hydration Check-in",
    reading: "5/8 glasses",
    detail: "1.25 L consumed · 3 glasses remaining for daily target",
  },
  {
    id: "act-5",
    time: "04:05 PM",
    category: "Heart Rate",
    title: "Active Afternoon Reading",
    reading: "72 bpm",
    detail: "Normal post-walk recovery rate",
  },
];

export const CARE_SPECIALISTS: CareSpecialist[] = [
  {
    id: "doc-2",
    name: "Dr. Marcus Chen, MD",
    specialty: "Sleep & Recovery Medicine",
    availability: "Available today · Video & In-Person",
    summary: "Specializes in sleep consistency, circadian alignment, and daytime fatigue.",
    matchScore: 96,
    matchReason: "Top AI match: sleep averaged 7h 42m vs your 8h recovery target.",
    recommended: true,
    slots: [
      { id: "slot-doc2-1", day: "Today", time: "2:30 PM", label: "Today · 2:30 PM" },
      { id: "slot-doc2-2", day: "Today", time: "4:45 PM", label: "Today · 4:45 PM" },
      { id: "slot-doc2-3", day: "Tomorrow", time: "10:00 AM", label: "Tomorrow · 10:00 AM" },
      { id: "slot-doc2-4", day: "Thu", time: "11:15 AM", label: "Thu · 11:15 AM" },
    ],
  },
  {
    id: "doc-1",
    name: "Dr. Elena Vance, MD",
    specialty: "Internal Medicine",
    availability: "Available today · Video & Messaging",
    summary: "Reviews weekly health reports, lab trends, and preventive care plans.",
    matchScore: 93,
    matchReason: "Great match for reviewing your 86/100 health score & hydration habits.",
    recommended: true,
    slots: [
      { id: "slot-doc1-1", day: "Today", time: "3:15 PM", label: "Today · 3:15 PM" },
      { id: "slot-doc1-2", day: "Tomorrow", time: "9:30 AM", label: "Tomorrow · 9:30 AM" },
      { id: "slot-doc1-3", day: "Tomorrow", time: "1:30 PM", label: "Tomorrow · 1:30 PM" },
      { id: "slot-doc1-4", day: "Fri", time: "10:30 AM", label: "Fri · 10:30 AM" },
    ],
  },
  {
    id: "doc-3",
    name: "Dr. Priya Nair, MD",
    specialty: "Preventive Cardiology",
    availability: "Available Thu · Report review",
    summary: "Evaluates resting heart rate trends, activity readiness, and vascular health.",
    matchScore: 89,
    matchReason: "Recommended for resting heart rate (64 bpm) & aerobic step progression.",
    recommended: false,
    slots: [
      { id: "slot-doc3-1", day: "Tomorrow", time: "11:00 AM", label: "Tomorrow · 11:00 AM" },
      { id: "slot-doc3-2", day: "Thu", time: "9:00 AM", label: "Thu · 9:00 AM" },
      { id: "slot-doc3-3", day: "Thu", time: "2:00 PM", label: "Thu · 2:00 PM" },
      { id: "slot-doc3-4", day: "Fri", time: "3:30 PM", label: "Fri · 3:30 PM" },
    ],
  },
];

export function buildBarRects(series: number[], width = 110, height = 34, gap = 4) {
  const n = Math.max(1, series.length);
  const barWidth = (width - gap * (n - 1)) / n;
  return series.map((v, i) => {
    const clamped = Math.max(0, Math.min(1, v));
    const h = Math.max(4, clamped * (height - 2));
    return {
      x: Number((i * (barWidth + gap)).toFixed(1)),
      y: Number((height - h).toFixed(1)),
      width: Number(barWidth.toFixed(1)),
      height: Number(h.toFixed(1)),
      rx: Number(Math.min(2.5, barWidth / 2).toFixed(1)),
    };
  });
}

export function buildLinePoints(series: number[], width = 110, height = 34) {
  const n = series.length;
  if (n === 0) return { path: "", dots: [] as Array<{ cx: number; cy: number }> };
  const pts = series.map((v, i) => {
    const clamped = Math.max(0, Math.min(1, v));
    const x = n === 1 ? width / 2 : 4 + (i * (width - 8)) / (n - 1);
    const y = height - 4 - clamped * (height - 8);
    return [Number(x.toFixed(1)), Number(y.toFixed(1))] as const;
  });

  const path = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p[0]} ${p[1]}`).join("");
  const dotIndices =
    n >= 4 ? [Math.floor(n / 4), Math.floor(n / 2), Math.floor((3 * n) / 4)] : [0];
  const dots = dotIndices.map((idx) => ({ cx: pts[idx][0], cy: pts[idx][1] }));
  return { path, dots };
}

export function filterActivityEntries(
  entries: ActivityEntry[],
  query: string,
  category: string,
): ActivityEntry[] {
  const q = query.trim().toLowerCase();
  return entries.filter((item) => {
    const matchesCategory = category === "All" || item.category === category;
    if (!matchesCategory) return false;
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.detail.toLowerCase().includes(q) ||
      item.reading.toLowerCase().includes(q)
    );
  });
}

export function parseSseLines(lines: string[]): Array<{ type: "token"; text: string } | { type: "done"; conversationId?: string }> {
  const events: Array<{ type: "token"; text: string } | { type: "done"; conversationId?: string }> = [];
  for (const line of lines) {
    if (!line.startsWith("data:")) continue;
    try {
      const evt = JSON.parse(line.slice(5).trim()) as { type?: string; text?: string; conversationId?: string };
      if (evt.type === "token" && typeof evt.text === "string") {
        events.push({ type: "token", text: evt.text });
      } else if (evt.type === "done") {
        events.push({ type: "done", conversationId: evt.conversationId });
      }
    } catch {
      // Ignore malformed SSE chunks
    }
  }
  return events;
}
