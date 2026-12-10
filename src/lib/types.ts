export type NavTab = "home" | "stats" | "activity" | "care" | "assistant";
export type MetricRange = "today" | "week";
export type ConnectionMode = "checking" | "live" | "demo";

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
  range: MetricRange;
  steps: { value: number; goal: number; series: number[] };
  heartRate: { value: number; unit: string; resting: number; series: number[] };
  sleep: { hours: number; minutes: number; goalHours: number; series: number[] };
  water: { glasses: number; goal: number; series: number[] };
}

export interface ChatMessage {
  id: string;
  sender: "user" | "viora" | "error";
  text: string;
  retryText?: string;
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
