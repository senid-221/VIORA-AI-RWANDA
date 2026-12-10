import { useState } from "react";
import type { HealthSummary, MetricRange, Metrics } from "../lib/types";
import { MetricBarChart, MetricLineChart } from "./MetricChart";
import { ArrowLeftIcon, ArrowRightIcon } from "./VioraIcons";

interface StatsViewProps {
  summary: HealthSummary;
  metrics: Metrics;
  range: MetricRange;
  onRangeChange: (next: MetricRange) => void;
  onAskReport: () => void;
}

export function StatsView({
  summary,
  metrics,
  range,
  onRangeChange,
  onAskReport,
}: StatsViewProps) {
  const [step, setStep] = useState<0 | 1>(0);

  const stepPct = Math.round((metrics.steps.value / metrics.steps.goal) * 100);
  const waterPct = Math.round((metrics.water.glasses / metrics.water.goal) * 100);
  const sleepMinutes = metrics.sleep.hours * 60 + metrics.sleep.minutes;
  const sleepPct = Math.round((sleepMinutes / (metrics.sleep.goalHours * 60)) * 100);

  const rows = [
    {
      metric: "Steps",
      current: metrics.steps.value.toLocaleString("en-US"),
      target: metrics.steps.goal.toLocaleString("en-US"),
      completion: `${stepPct}%`,
      status: stepPct >= 75 ? "On track" : "Building",
    },
    {
      metric: "Heart rate",
      current: `${metrics.heartRate.value} ${metrics.heartRate.unit}`,
      target: `Resting ${metrics.heartRate.resting} bpm`,
      completion: "Optimal",
      status: "In range",
    },
    {
      metric: "Sleep",
      current: `${metrics.sleep.hours}h ${metrics.sleep.minutes}m`,
      target: `${metrics.sleep.goalHours}h 00m`,
      completion: `${sleepPct}%`,
      status: sleepPct >= 95 ? "Goal met" : "Needs consistency",
    },
    {
      metric: "Water",
      current: `${metrics.water.glasses}/${metrics.water.goal} glass`,
      target: `${metrics.water.goal} glass`,
      completion: `${waterPct}%`,
      status: waterPct >= 75 ? "In range" : "Log more water",
    },
  ];

  return (
    <div className="flex h-full min-h-0 flex-col justify-between gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-[#14171c] sm:text-2xl">
            Health Statistics
          </h1>
          <p className="mt-0.5 text-[11px] text-[#68727c] sm:text-xs">
            Score {summary.score}/{summary.outOf} · {summary.note}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="viora-frost inline-flex items-center rounded-full p-1"
            role="group"
            aria-label="Statistics range"
          >
            <button
              type="button"
              onClick={() => onRangeChange("today")}
              aria-pressed={range === "today"}
              className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                range === "today"
                  ? "bg-[#0e1116] text-white"
                  : "text-[#68727c] hover:text-[#14171c]"
              }`}
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => onRangeChange("week")}
              aria-pressed={range === "week"}
              className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                range === "week"
                  ? "bg-[#0e1116] text-white"
                  : "text-[#68727c] hover:text-[#14171c]"
              }`}
            >
              This Week
            </button>
          </div>

          <button
            type="button"
            onClick={onAskReport}
            className="whitespace-nowrap rounded-full bg-[#0e1116] px-3.5 py-1.5 text-xs font-semibold text-white transition-transform hover:-translate-y-0.5"
          >
            Explain my report
          </button>
        </div>
      </div>

      {step === 0 ? (
        <div className="grid flex-1 min-h-0 grid-cols-2 gap-2.5 sm:gap-4 content-start">
          <article className="viora-frost rounded-[20px] p-3.5 sm:rounded-[22px] sm:p-5">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-xs font-bold text-[#14171c] sm:text-sm">Steps</h2>
              <span className="text-base font-extrabold tabular-nums text-[#14171c] sm:text-xl">
                {metrics.steps.value.toLocaleString("en-US")}
              </span>
            </div>
            <div className="mt-2 text-[#14171c] sm:mt-3">
              <MetricBarChart series={metrics.steps.series} label="Steps" />
            </div>
            <p className="mt-1.5 text-[10px] text-[#68727c] sm:text-xs">
              Goal {metrics.steps.goal.toLocaleString("en-US")} ({stepPct}%)
            </p>
          </article>

          <article className="viora-frost rounded-[20px] p-3.5 sm:rounded-[22px] sm:p-5">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-xs font-bold text-[#14171c] sm:text-sm">Heart rate</h2>
              <span className="text-base font-extrabold tabular-nums text-[#14171c] sm:text-xl">
                {metrics.heartRate.value} {metrics.heartRate.unit}
              </span>
            </div>
            <div className="mt-2 text-[#14171c] sm:mt-3">
              <MetricLineChart series={metrics.heartRate.series} label="Heart rate" />
            </div>
            <p className="mt-1.5 text-[10px] text-[#68727c] sm:text-xs">
              Resting {metrics.heartRate.resting} bpm
            </p>
          </article>

          <article className="viora-frost rounded-[20px] p-3.5 sm:rounded-[22px] sm:p-5">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-xs font-bold text-[#14171c] sm:text-sm">Sleep</h2>
              <span className="text-base font-extrabold tabular-nums text-[#14171c] sm:text-xl">
                {metrics.sleep.hours}h {metrics.sleep.minutes}m
              </span>
            </div>
            <div className="mt-2 text-[#14171c] sm:mt-3">
              <MetricBarChart series={metrics.sleep.series} label="Sleep" />
            </div>
            <p className="mt-1.5 text-[10px] text-[#68727c] sm:text-xs">
              Goal {metrics.sleep.goalHours}h ({sleepPct}%)
            </p>
          </article>

          <article className="viora-frost rounded-[20px] p-3.5 sm:rounded-[22px] sm:p-5">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-xs font-bold text-[#14171c] sm:text-sm">Water</h2>
              <span className="text-base font-extrabold tabular-nums text-[#14171c] sm:text-xl">
                {metrics.water.glasses}/{metrics.water.goal}
              </span>
            </div>
            <div className="mt-2 text-[#14171c] sm:mt-3">
              <MetricLineChart series={metrics.water.series} withDots label="Water" />
            </div>
            <p className="mt-1.5 text-[10px] text-[#68727c] sm:text-xs">
              Daily target {waterPct}%
            </p>
          </article>
        </div>
      ) : (
        <div className="viora-frost flex-1 min-h-0 overflow-x-auto rounded-[22px]">
          <table className="w-full border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-white/60 text-[11px] font-semibold text-[#68727c] sm:text-xs">
                <th className="px-3.5 py-3 sm:px-5">Metric</th>
                <th className="px-3 py-3 text-right sm:px-5">Current</th>
                <th className="hidden px-5 py-3 text-right sm:table-cell">Target</th>
                <th className="px-3 py-3 text-right sm:px-5">Progress</th>
                <th className="px-3.5 py-3 sm:px-5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/50">
              {rows.map((row) => (
                <tr key={row.metric} className="transition-colors hover:bg-white/35">
                  <td className="px-3.5 py-3 font-bold text-[#14171c] sm:px-5 sm:py-3.5">
                    {row.metric}
                  </td>
                  <td className="px-3 py-3 text-right font-mono text-xs font-semibold tabular-nums text-[#14171c] sm:px-5 sm:py-3.5">
                    {row.current}
                  </td>
                  <td className="hidden px-5 py-3.5 text-right font-mono text-xs tabular-nums text-[#68727c] sm:table-cell">
                    {row.target}
                  </td>
                  <td className="px-3 py-3 text-right font-mono text-xs font-semibold tabular-nums text-[#14171c] sm:px-5 sm:py-3.5">
                    {row.completion}
                  </td>
                  <td className="px-3.5 py-3 text-xs font-medium text-[#4f5861] sm:px-5 sm:py-3.5">
                    {row.status}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="viora-frost flex items-center justify-between rounded-full px-3 py-2">
        <button
          type="button"
          onClick={() => setStep(0)}
          disabled={step === 0}
          aria-label="Previous statistics page"
          className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-[#14171c] transition-opacity disabled:opacity-40"
        >
          <ArrowLeftIcon className="h-3 w-3" />
          <span>Back</span>
        </button>

        <span className="text-xs font-semibold text-[#68727c]">
          {step === 0 ? "1 / 2 · Trend Charts" : "2 / 2 · Breakdown Table"}
        </span>

        <button
          type="button"
          onClick={() => setStep(1)}
          disabled={step === 1}
          aria-label="Next statistics page"
          className="inline-flex items-center gap-1.5 rounded-full bg-[#0e1116] px-3.5 py-1.5 text-xs font-semibold text-white transition-opacity disabled:opacity-40"
        >
          <span>Next</span>
          <ArrowRightIcon className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}
