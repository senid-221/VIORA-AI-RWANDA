import type {
  ChatMessage,
  ConnectionMode,
  HealthSummary,
  MetricRange,
  Metrics,
  Profile,
} from "../lib/types";
import { MetricBarChart, MetricLineChart } from "./MetricChart";
import { VioraChatPanel } from "./VioraChatPanel";
import {
  ArrowUpIcon,
  ChevronRightIcon,
  PlusIcon,
  SparkleIcon,
  StethoscopeIcon,
} from "./VioraIcons";

interface DashboardHomeProps {
  profile: Profile;
  summary: HealthSummary;
  metrics: Metrics;
  range: MetricRange;
  loading: boolean;
  mode: ConnectionMode;
  onAdjustWater: (delta: number) => void;
  onOpenStats: () => void;
  onOpenCare: () => void;
  onExplainReport: () => void;
  onAskVioraFocus: () => void;
  chatMessages: ChatMessage[];
  isStreaming: boolean;
  onSendMessage: (text: string) => void;
  onResetChat: () => void;
  onOpenOnboarding: () => void;
  chatFocusTrigger: number;
}

export function DashboardHome({
  profile,
  summary,
  metrics,
  range,
  loading,
  mode,
  onAdjustWater,
  onOpenStats,
  onOpenCare,
  onExplainReport,
  onAskVioraFocus,
  chatMessages,
  isStreaming,
  onSendMessage,
  onResetChat,
  onOpenOnboarding,
  chatFocusTrigger,
}: DashboardHomeProps) {
  return (
    <div className="grid h-full min-h-0 grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_370px] lg:gap-6">
      <div className="flex flex-col gap-2.5 sm:gap-3.5">
        <h1 className="text-[24px] font-extrabold leading-[1.08] tracking-[-0.03em] text-[#14171c] sm:text-[34px]">
          Hello,{" "}
          <br className="hidden sm:inline" />
          {profile.name}!
        </h1>

        <article className="viora-frost rounded-[20px] p-3.5 sm:rounded-[22px] sm:p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white bg-white/75 text-[#14171c] sm:h-11 sm:w-11">
                <StethoscopeIcon className="h-[18px] w-[18px]" />
              </span>
              <div>
                <p className="text-[11px] font-medium text-[#68727c]">
                  Today&apos;s health score
                </p>
                <div className="mt-0.5 flex items-center gap-2">
                  <span
                    className={`text-[24px] font-extrabold leading-none tracking-tight tabular-nums text-[#14171c] sm:text-[28px] ${
                      loading ? "opacity-45" : ""
                    }`}
                  >
                    {summary.score}
                    <small className="text-xs font-semibold text-[#68727c] sm:text-sm">
                      /{summary.outOf}
                    </small>
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#e3f6e9] px-2 py-0.5 text-[10px] font-bold text-[#2fae5b] tabular-nums">
                    <ArrowUpIcon className="h-2.5 w-2.5" />
                    {Math.abs(summary.deltaPct).toFixed(2)}%
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onExplainReport()}
              className="viora-chip-white shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-[11px] font-semibold text-[#14171c] transition-transform hover:-translate-y-0.5 sm:px-3.5 sm:text-xs"
            >
              Explain report
            </button>
          </div>
          <p className="mt-2 text-[11px] text-[#68727c] sm:text-xs">{summary.note}</p>
        </article>

        <div className="flex items-baseline justify-between gap-2 pt-0.5">
          <h2 className="text-xs font-bold tracking-tight text-[#14171c] sm:text-sm">
            {range === "today" ? "Today at a glance" : "This week at a glance"}
          </h2>

          <div className="flex items-center gap-2.5">
            <span
              role="status"
              className={`inline-flex items-center gap-1.5 rounded-full border border-white/65 bg-white/55 px-2.5 py-0.5 text-[10px] font-semibold ${
                mode === "live" ? "text-[#2fae5b]" : "text-[#68727c]"
              }`}
            >
              <i
                className={`h-1.5 w-1.5 rounded-full ${
                  mode === "live"
                    ? "bg-[#2fae5b] shadow-[0_0_5px_rgba(47,174,91,0.6)]"
                    : "bg-[#9aa4ad]"
                }`}
              />
              <span>
                {mode === "live"
                  ? "Connected"
                  : mode === "demo"
                    ? "Sample readings"
                    : "Checking…"}
              </span>
            </span>

            <button
              type="button"
              onClick={onOpenStats}
              className="shrink-0 whitespace-nowrap text-[11px] font-semibold text-[#68727c] transition-colors hover:text-[#14171c] sm:text-xs"
            >
              See all
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
          <article className="viora-frost flex flex-col gap-1.5 rounded-[18px] p-3 sm:gap-2 sm:rounded-[20px] sm:p-4">
            <span className="text-[19px] font-extrabold leading-tight tracking-tight tabular-nums text-[#14171c] sm:text-[22px]">
              {metrics.steps.value.toLocaleString("en-US")}
            </span>
            <div className="text-[#14171c]">
              <MetricBarChart series={metrics.steps.series} label="Steps" />
            </div>
            <div className="flex items-center justify-between text-[10px] font-medium text-[#68727c] sm:text-[11px]">
              <span>Step</span>
              <span className="tabular-nums">Goal {metrics.steps.goal.toLocaleString("en-US")}</span>
            </div>
          </article>

          <article className="viora-frost flex flex-col gap-1.5 rounded-[18px] p-3 sm:gap-2 sm:rounded-[20px] sm:p-4">
            <span className="text-[19px] font-extrabold leading-tight tracking-tight tabular-nums text-[#14171c] sm:text-[22px]">
              {metrics.heartRate.value}{" "}
              <small className="text-[11px] font-semibold text-[#68727c] sm:text-xs">
                {metrics.heartRate.unit}
              </small>
            </span>
            <div className="text-[#14171c]">
              <MetricLineChart series={metrics.heartRate.series} label="Heart rate" />
            </div>
            <div className="flex items-center justify-between text-[10px] font-medium text-[#68727c] sm:text-[11px]">
              <span>Heart rate</span>
              <span className="tabular-nums">Rest {metrics.heartRate.resting}</span>
            </div>
          </article>

          <article className="viora-frost flex flex-col gap-1.5 rounded-[18px] p-3 sm:gap-2 sm:rounded-[20px] sm:p-4">
            <span className="text-[19px] font-extrabold leading-tight tracking-tight tabular-nums text-[#14171c] sm:text-[22px]">
              {metrics.sleep.hours}
              <small className="text-[11px] font-semibold text-[#68727c] sm:text-xs">h</small>{" "}
              {metrics.sleep.minutes}
              <small className="text-[11px] font-semibold text-[#68727c] sm:text-xs">m</small>
            </span>
            <div className="text-[#14171c]">
              <MetricBarChart series={metrics.sleep.series} label="Sleep" />
            </div>
            <div className="flex items-center justify-between text-[10px] font-medium text-[#68727c] sm:text-[11px]">
              <span>Sleep</span>
              <span className="tabular-nums">Goal {metrics.sleep.goalHours}h</span>
            </div>
          </article>

          <article className="viora-frost flex flex-col gap-1.5 rounded-[18px] p-3 sm:gap-2 sm:rounded-[20px] sm:p-4">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[19px] font-extrabold leading-tight tracking-tight tabular-nums text-[#14171c] sm:text-[22px]">
                {metrics.water.glasses}/{metrics.water.goal}{" "}
                <small className="text-[10px] font-semibold text-[#68727c] sm:text-xs">glass</small>
              </span>
              {range === "today" && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onAdjustWater(-1)}
                    aria-label="Decrease water intake"
                    className="grid h-6 w-6 place-items-center rounded-full border border-white bg-white/80 text-xs font-bold text-[#14171c] transition-transform hover:scale-105 sm:h-7 sm:w-7"
                  >
                    −
                  </button>
                  <button
                    type="button"
                    onClick={() => onAdjustWater(1)}
                    aria-label="Add one glass of water"
                    className="grid h-6 w-6 place-items-center rounded-full bg-[#0e1116] text-white transition-transform hover:scale-105 sm:h-7 sm:w-7"
                  >
                    <PlusIcon className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                  </button>
                </div>
              )}
            </div>
            <div className="text-[#14171c]">
              <MetricLineChart series={metrics.water.series} withDots label="Water" />
            </div>
            <div className="flex items-center justify-between text-[10px] font-medium text-[#68727c] sm:text-[11px]">
              <span>Water</span>
              <span>{range === "today" ? "Daily intake" : "Weekly total"}</span>
            </div>
          </article>
        </div>

        <button
          type="button"
          onClick={onAskVioraFocus}
          className="viora-frost flex w-full items-center gap-3 rounded-full p-2 pr-4 transition-transform duration-150 hover:-translate-y-0.5"
        >
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#0e1116] text-white">
            <SparkleIcon className="h-5 w-5" />
          </span>
          <span className="flex-1 text-left text-xs font-bold text-[#14171c]">
            Ask Viora AI
          </span>
          <span className="text-[#68727c]">
            <ChevronRightIcon className="h-4 w-4" />
          </span>
        </button>
      </div>

      <div className="hidden h-full min-h-0 lg:block">
        <VioraChatPanel
          messages={chatMessages}
          isStreaming={isStreaming}
          mode={mode}
          onSendMessage={onSendMessage}
          onResetChat={onResetChat}
          onBack={onOpenCare}
          onOpenOnboarding={onOpenOnboarding}
          focusTrigger={chatFocusTrigger}
          variant="docked"
        />
      </div>
    </div>
  );
}
