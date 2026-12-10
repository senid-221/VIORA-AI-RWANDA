import fs from "node:fs";
import path from "node:path";

export interface Profile {
  name: string;
  avatarUrl: string;
  plan: string;
  dateLabel: string;
}

export interface HealthSummary {
  score: number;
  outOf: number;
  deltaPct: number;
  note: string;
}

export interface Metrics {
  range: "today" | "week";
  steps: { value: number; goal: number; series: number[] };
  heartRate: { value: number; unit: string; resting: number; series: number[] };
  sleep: { hours: number; minutes: number; goalHours: number; series: number[] };
  water: { glasses: number; goal: number; series: number[] };
}

export interface ActivityEntry {
  id: string;
  time: string;
  category: "Steps" | "Heart Rate" | "Sleep" | "Hydration";
  title: string;
  reading: string;
  detail: string;
}

export interface ConsultationSlot {
  id: string;
  day: string;
  time: string;
  label: string;
  booked?: boolean;
}

export interface CareSpecialist {
  id: string;
  name: string;
  specialty: string;
  availability: string;
  summary: string;
  matchScore: number;
  matchReason: string;
  recommended: boolean;
  slots: ConsultationSlot[];
}

export type ConsultType = "Video Visit" | "In-Person" | "Messaging";

export interface CareBooking {
  id: string;
  specialistId: string;
  specialistName: string;
  specialty: string;
  consultType: ConsultType;
  slotId: string;
  slotLabel: string;
  reason: string;
  includeReport: boolean;
  status: "Confirmed" | "Cancelled";
  createdAt: string;
}

export interface StoredChatMessage {
  role: "user" | "model";
  text: string;
  createdAt: string;
}

export interface VioraPersistedState {
  profile: Profile;
  waterGlassesToday: number;
  stepsToday: number;
  heartRateToday: number;
  activities: ActivityEntry[];
  bookings: CareBooking[];
  conversations: Record<string, StoredChatMessage[]>;
}

export const DEFAULT_PROFILE: Profile = {
  name: "David Peterson",
  avatarUrl: "/assets/avatar.jpg",
  plan: "Pro",
  dateLabel: "Mon, Sep 14",
};

export const DEFAULT_ACTIVITIES: ActivityEntry[] = [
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
    matchReason: "Great match for overall 86/100 report review & hydration habits.",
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

export const TODAY_METRICS_BASE: Omit<Metrics, "water"> = {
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
};

export const WEEK_METRICS_BASE: Metrics = {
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
};

function createInitialState(): VioraPersistedState {
  return {
    profile: { ...DEFAULT_PROFILE },
    waterGlassesToday: 5,
    stepsToday: TODAY_METRICS_BASE.steps.value,
    heartRateToday: TODAY_METRICS_BASE.heartRate.value,
    activities: DEFAULT_ACTIVITIES.map((item) => ({ ...item })),
    bookings: [],
    conversations: {},
  };
}

export interface VioraStore {
  getProfile: () => Profile;
  updateProfile: (patch: Partial<Pick<Profile, "name" | "plan">>) => Profile;
  getSummary: () => HealthSummary;
  getMetrics: (range: unknown) => Metrics;
  adjustWater: (delta: number) => Metrics["water"];
  listActivities: (category?: string, query?: string) => ActivityEntry[];
  addActivity: (input: {
    category: ActivityEntry["category"];
    title: string;
    reading: string;
    detail?: string;
    numericValue?: number;
  }) => { entry: ActivityEntry; metrics: Metrics };
  listSpecialists: () => CareSpecialist[];
  listBookings: () => CareBooking[];
  createBooking: (input: {
    specialistId: string;
    consultType?: ConsultType;
    slotId?: string;
    reason: string;
    includeReport?: boolean;
  }) => { booking?: CareBooking; error?: string; statusCode?: number };
  cancelBooking: (id: string) => CareBooking | null;
  rescheduleBooking: (id: string, slotId: string) => { booking?: CareBooking; error?: string; statusCode?: number };
  getChatHistory: (conversationId: string) => StoredChatMessage[];
  appendChatTurn: (conversationId: string, userText: string, modelText: string) => void;
  clearChatHistory: (conversationId: string) => void;
}

function formatCurrentTime(): string {
  const now = new Date();
  let hours = now.getHours();
  const mins = String(now.getMinutes()).padStart(2, "0");
  const suffix = hours >= 12 ? "PM" : "AM";
  hours = hours % 12 || 12;
  return `${String(hours).padStart(2, "0")}:${mins} ${suffix}`;
}

export function createVioraStore(options: { storePath?: string; memoryOnly?: boolean } = {}): VioraStore {
  const memoryOnly = Boolean(options.memoryOnly);
  const storePath =
    options.storePath ?? path.resolve(process.cwd(), ".viora-data", "viora-state.json");

  let state = createInitialState();

  if (!memoryOnly && fs.existsSync(storePath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(storePath, "utf8")) as Partial<VioraPersistedState>;
      state = {
        ...createInitialState(),
        ...parsed,
        profile: { ...DEFAULT_PROFILE, ...(parsed.profile ?? {}) },
        activities: Array.isArray(parsed.activities) ? parsed.activities : DEFAULT_ACTIVITIES.map((a) => ({ ...a })),
        bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
        conversations: parsed.conversations && typeof parsed.conversations === "object" ? parsed.conversations : {},
      };
    } catch {
      state = createInitialState();
    }
  }

  function persist() {
    if (memoryOnly) return;
    try {
      fs.mkdirSync(path.dirname(storePath), { recursive: true });
      fs.writeFileSync(storePath, JSON.stringify(state, null, 2), "utf8");
    } catch {
      // Ignore disk persistence errors in read-only environments
    }
  }

  function getMetrics(rangeParam: unknown): Metrics {
    if (rangeParam === "week") {
      const extraWater = state.waterGlassesToday - 5;
      const extraSteps = state.stepsToday - TODAY_METRICS_BASE.steps.value;
      return {
        ...WEEK_METRICS_BASE,
        steps: {
          ...WEEK_METRICS_BASE.steps,
          value: Math.max(0, WEEK_METRICS_BASE.steps.value + extraSteps),
        },
        water: {
          ...WEEK_METRICS_BASE.water,
          glasses: Math.max(0, WEEK_METRICS_BASE.water.glasses + extraWater),
        },
      };
    }

    const ratio = Math.min(1, state.waterGlassesToday / 8);
    const stepRatio = Math.min(1, state.stepsToday / TODAY_METRICS_BASE.steps.goal);
    const stepSeries = [...TODAY_METRICS_BASE.steps.series];
    stepSeries[stepSeries.length - 1] = Number(Math.max(0.15, stepRatio).toFixed(2));

    return {
      range: "today",
      steps: {
        value: state.stepsToday,
        goal: TODAY_METRICS_BASE.steps.goal,
        series: stepSeries,
      },
      heartRate: {
        ...TODAY_METRICS_BASE.heartRate,
        value: state.heartRateToday,
      },
      sleep: { ...TODAY_METRICS_BASE.sleep },
      water: {
        glasses: state.waterGlassesToday,
        goal: 8,
        series: [0.2, 0.45, 0.35, 0.8, 0.5, 0.65, 0.4, ratio],
      },
    };
  }

  function getSummary(): HealthSummary {
    const waterBonus = state.waterGlassesToday - 5;
    const stepBonus = state.stepsToday > TODAY_METRICS_BASE.steps.value ? 1 : 0;
    const score = Math.max(60, Math.min(99, 86 + Math.max(-2, Math.min(4, waterBonus)) + stepBonus));
    const deltaPct = Number((4.0 + waterBonus * 0.25).toFixed(2));
    return {
      score,
      outOf: 100,
      deltaPct,
      note:
        deltaPct >= 0
          ? `More than +${deltaPct.toFixed(2)}% than last week.`
          : `${deltaPct.toFixed(2)}% compared to last week.`,
    };
  }

  function listSpecialists(): CareSpecialist[] {
    const activeSlotIds = new Set(
      state.bookings.filter((b) => b.status === "Confirmed").map((b) => b.slotId),
    );
    return CARE_SPECIALISTS.map((doc) => ({
      ...doc,
      matchReason:
        doc.id === "doc-1"
          ? `Great match for reviewing your ${getSummary().score}/100 health score & ${state.waterGlassesToday}/8 hydration.`
          : doc.id === "doc-3"
            ? `Recommended for your ${state.heartRateToday} bpm reading (resting 64 bpm) & ${state.stepsToday.toLocaleString("en-US")} steps.`
            : doc.matchReason,
      slots: doc.slots.map((s) => ({
        ...s,
        booked: activeSlotIds.has(s.id),
      })),
    }));
  }

  return {
    getProfile: () => ({ ...state.profile }),
    updateProfile(patch) {
      if (typeof patch.name === "string" && patch.name.trim()) {
        state.profile.name = patch.name.trim().slice(0, 80);
      }
      if (typeof patch.plan === "string" && patch.plan.trim()) {
        state.profile.plan = patch.plan.trim().slice(0, 20);
      }
      persist();
      return { ...state.profile };
    },
    getSummary,
    getMetrics,
    adjustWater(delta) {
      const step = delta >= 0 ? 1 : -1;
      state.waterGlassesToday = Math.max(0, Math.min(12, state.waterGlassesToday + step));
      persist();
      return getMetrics("today").water;
    },
    listActivities(category = "All", query = "") {
      const q = query.trim().toLowerCase();
      return state.activities.filter((item) => {
        if (category && category !== "All" && item.category !== category) return false;
        if (!q) return true;
        return (
          item.title.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          item.detail.toLowerCase().includes(q) ||
          item.reading.toLowerCase().includes(q)
        );
      });
    },
    addActivity(input) {
      const entry: ActivityEntry = {
        id: `act-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        time: formatCurrentTime(),
        category: input.category,
        title: input.title.trim(),
        reading: input.reading.trim(),
        detail: (input.detail ?? "Logged via Viora web app").trim(),
      };
      state.activities = [entry, ...state.activities];

      if (input.category === "Steps" && typeof input.numericValue === "number" && input.numericValue > 0) {
        state.stepsToday = Math.min(50000, state.stepsToday + Math.round(input.numericValue));
      } else if (input.category === "Heart Rate" && typeof input.numericValue === "number" && input.numericValue >= 40 && input.numericValue <= 200) {
        state.heartRateToday = Math.round(input.numericValue);
      } else if (input.category === "Hydration") {
        const addGlasses = typeof input.numericValue === "number" && input.numericValue > 0 ? Math.round(input.numericValue) : 1;
        state.waterGlassesToday = Math.min(12, state.waterGlassesToday + addGlasses);
      }

      persist();
      return { entry, metrics: getMetrics("today") };
    },
    listSpecialists,
    listBookings: () => [...state.bookings],
    createBooking(input) {
      const specialist = CARE_SPECIALISTS.find((d) => d.id === input.specialistId);
      if (!specialist) {
        return { error: "Specialist not found", statusCode: 404 };
      }
      const chosenSlot =
        (input.slotId ? specialist.slots.find((s) => s.id === input.slotId) : undefined) ??
        specialist.slots[0];
      if (!chosenSlot) {
        return { error: "Consultation slot not found", statusCode: 400 };
      }
      const alreadyBooked = state.bookings.some(
        (b) => b.status === "Confirmed" && b.slotId === chosenSlot.id,
      );
      if (alreadyBooked) {
        return { error: "That time slot is already booked. Please choose another slot.", statusCode: 409 };
      }

      const booking: CareBooking = {
        id: `book-${Date.now().toString(36)}`,
        specialistId: specialist.id,
        specialistName: specialist.name,
        specialty: specialist.specialty,
        consultType: input.consultType ?? "Video Visit",
        slotId: chosenSlot.id,
        slotLabel: chosenSlot.label,
        reason: input.reason.trim(),
        includeReport: input.includeReport !== false,
        status: "Confirmed",
        createdAt: new Date().toISOString(),
      };
      state.bookings = [booking, ...state.bookings];
      persist();
      return { booking };
    },
    cancelBooking(id) {
      const idx = state.bookings.findIndex((b) => b.id === id);
      if (idx === -1) return null;
      const updated: CareBooking = { ...state.bookings[idx], status: "Cancelled" };
      state.bookings = state.bookings.map((b, i) => (i === idx ? updated : b));
      persist();
      return updated;
    },
    rescheduleBooking(id, slotId) {
      const existing = state.bookings.find((b) => b.id === id);
      if (!existing) return { error: "Booking not found", statusCode: 404 };
      const specialist = CARE_SPECIALISTS.find((d) => d.id === existing.specialistId);
      const slot = specialist?.slots.find((s) => s.id === slotId);
      if (!slot) return { error: "Slot not found", statusCode: 400 };
      const conflict = state.bookings.some(
        (b) => b.id !== id && b.status === "Confirmed" && b.slotId === slot.id,
      );
      if (conflict) return { error: "That time slot is already booked.", statusCode: 409 };
      const updated: CareBooking = {
        ...existing,
        slotId: slot.id,
        slotLabel: slot.label,
        status: "Confirmed",
      };
      state.bookings = state.bookings.map((b) => (b.id === id ? updated : b));
      persist();
      return { booking: updated };
    },
    getChatHistory(conversationId) {
      return [...(state.conversations[conversationId] ?? [])];
    },
    appendChatTurn(conversationId, userText, modelText) {
      const now = new Date().toISOString();
      const current = state.conversations[conversationId] ?? [];
      state.conversations[conversationId] = [
        ...current.slice(-18),
        { role: "user", text: userText, createdAt: now },
        { role: "model", text: modelText, createdAt: now },
      ];
      persist();
    },
    clearChatHistory(conversationId) {
      delete state.conversations[conversationId];
      persist();
    },
  };
}
