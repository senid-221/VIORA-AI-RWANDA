import { useState } from "react";
import { paginateSlice } from "../lib/routes";
import type { ActivityEntry } from "../lib/types";
import { filterActivityEntries } from "../lib/vioraUtils";
import { ArrowLeftIcon, ArrowRightIcon, PlusIcon, SearchIcon } from "./VioraIcons";

const CATEGORIES = ["All", "Steps", "Heart Rate", "Sleep", "Hydration"] as const;
const LOG_CATEGORIES: ActivityEntry["category"][] = [
  "Steps",
  "Heart Rate",
  "Sleep",
  "Hydration",
];

interface ActivityViewProps {
  entries: ActivityEntry[];
  externalQuery?: string;
  onCreateActivity: (input: {
    category: ActivityEntry["category"];
    title: string;
    reading: string;
    detail?: string;
    numericValue?: number;
  }) => Promise<void>;
  onAskAboutActivity: (prompt: string) => void;
}

export function ActivityView({
  entries,
  externalQuery = "",
  onCreateActivity,
  onAskAboutActivity,
}: ActivityViewProps) {
  const [localQuery, setLocalQuery] = useState("");
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("All");
  const [page, setPage] = useState(0);
  const [composeOpen, setComposeOpen] = useState(false);

  const [newCategory, setNewCategory] = useState<ActivityEntry["category"]>("Steps");
  const [newTitle, setNewTitle] = useState("");
  const [newReading, setNewReading] = useState("");
  const [newNumeric, setNewNumeric] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const effectiveQuery = localQuery || externalQuery;
  const filtered = filterActivityEntries(entries, effectiveQuery, category);
  const paged = paginateSlice(filtered, page, 3);

  const handleSelectCategory = (cat: (typeof CATEGORIES)[number]) => {
    setCategory(cat);
    setPage(0);
  };

  const handleSaveEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTitle.trim();
    const reading = newReading.trim();
    if (!title || !reading) {
      setFormError("Please enter both a title and a reading.");
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      const num = newNumeric.trim() ? Number(newNumeric) : undefined;
      await onCreateActivity({
        category: newCategory,
        title,
        reading,
        numericValue: Number.isFinite(num) ? num : undefined,
      });
      setNewTitle("");
      setNewReading("");
      setNewNumeric("");
      setComposeOpen(false);
      setCategory("All");
      setPage(0);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not save activity.");
    } finally {
      setSubmitting(false);
    }
  };

  if (composeOpen) {
    return (
      <div className="flex h-full min-h-0 flex-col justify-between gap-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-[#14171c] sm:text-2xl">
              Log New Activity
            </h1>
            <p className="mt-0.5 text-xs text-[#68727c]">
              Save a reading to your live Viora health feed.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setComposeOpen(false)}
            className="viora-chip-white inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-[#14171c]"
          >
            <ArrowLeftIcon className="h-3 w-3" />
            <span>Back to Feed</span>
          </button>
        </div>

        <form
          onSubmit={handleSaveEntry}
          className="viora-frost flex flex-1 min-h-0 flex-col justify-between rounded-[24px] p-5"
        >
          <div className="space-y-3.5">
            <div>
              <span className="text-xs font-bold text-[#14171c]">Category</span>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {LOG_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setNewCategory(cat)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      newCategory === cat
                        ? "bg-[#0e1116] text-white"
                        : "viora-chip-white text-[#14171c]"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block text-xs font-bold text-[#14171c]">
                Activity Title
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Evening Walk"
                  className="mt-1 w-full rounded-full border border-white/80 bg-white/75 px-4 py-2 text-xs font-medium text-[#14171c] placeholder:text-[#68727c] focus:outline-none"
                />
              </label>

              <label className="block text-xs font-bold text-[#14171c]">
                Reading Label
                <input
                  type="text"
                  value={newReading}
                  onChange={(e) => setNewReading(e.target.value)}
                  placeholder="e.g. 1,500 steps or 68 bpm"
                  className="mt-1 w-full rounded-full border border-white/80 bg-white/75 px-4 py-2 text-xs font-medium text-[#14171c] placeholder:text-[#68727c] focus:outline-none"
                />
              </label>
            </div>

            <label className="block text-xs font-bold text-[#14171c]">
              Metric Value (optional, updates live dashboard)
              <input
                type="number"
                value={newNumeric}
                onChange={(e) => setNewNumeric(e.target.value)}
                placeholder="e.g. 1500"
                className="mt-1 w-full max-w-xs rounded-full border border-white/80 bg-white/75 px-4 py-2 text-xs font-medium text-[#14171c] placeholder:text-[#68727c] focus:outline-none"
              />
            </label>

            {formError && (
              <p className="text-xs font-semibold text-[#b23b3b]">{formError}</p>
            )}
          </div>

          <div className="flex items-center justify-between pt-3">
            <button
              type="button"
              onClick={() => setComposeOpen(false)}
              className="viora-chip-white inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-[#14171c]"
            >
              <ArrowLeftIcon className="h-3 w-3" />
              <span>Back</span>
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#0e1116] px-5 py-2 text-xs font-semibold text-white disabled:opacity-50"
            >
              <span>{submitting ? "Saving..." : "Save Activity"}</span>
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col justify-between gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-[#14171c] sm:text-2xl">
            Activity &amp; Daily Log
          </h1>
          <p className="mt-0.5 text-[11px] text-[#68727c] sm:text-xs">
            Steps, heart rate zones, sleep recovery, and hydration check-ins.
          </p>
        </div>

        <div className="flex w-full items-center gap-2 sm:w-auto">
          <div className="viora-frost flex flex-1 items-center gap-2 rounded-full px-3.5 py-1.5 sm:w-52">
            <SearchIcon className="h-3.5 w-3.5 shrink-0 text-[#68727c]" />
            <input
              type="search"
              value={localQuery}
              onChange={(e) => {
                setLocalQuery(e.target.value);
                setPage(0);
              }}
              placeholder="Filter activity..."
              aria-label="Filter activity log"
              className="min-w-0 flex-1 bg-transparent text-xs text-[#14171c] placeholder:text-[#68727c] focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => setComposeOpen(true)}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#0e1116] px-3.5 py-2 text-xs font-semibold text-white"
          >
            <PlusIcon className="h-3 w-3" />
            <span>Log Activity</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by category">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => handleSelectCategory(cat)}
            aria-pressed={category === cat}
            className={`whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-semibold transition-all sm:px-3.5 sm:py-1.5 sm:text-xs ${
              category === cat
                ? "bg-[#0e1116] text-white"
                : "viora-chip-white text-[#14171c] hover:-translate-y-0.5"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {paged.items.length === 0 ? (
        <div className="viora-frost flex flex-1 flex-col items-center justify-center rounded-[22px] p-8 text-center">
          <p className="text-sm font-bold text-[#14171c]">
            No activity entries match your filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setLocalQuery("");
              handleSelectCategory("All");
            }}
            className="mt-4 rounded-full bg-[#0e1116] px-4 py-2 text-xs font-semibold text-white"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="flex flex-1 min-h-0 flex-col gap-2.5 overflow-hidden">
          {paged.items.map((entry) => (
            <article
              key={entry.id}
              className="viora-frost flex items-center justify-between gap-3 rounded-[18px] px-4 py-3 sm:rounded-[20px] sm:px-5 sm:py-3.5"
            >
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-medium text-[#68727c] sm:text-[11px]">
                  <span className="font-mono tabular-nums">{entry.time}</span> · {entry.category}
                </p>
                <h2 className="truncate text-xs font-bold text-[#14171c] sm:text-sm">
                  {entry.title}
                </h2>
                <p className="truncate text-[11px] text-[#68727c] sm:text-xs">{entry.detail}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2.5">
                <span className="font-mono text-xs font-extrabold tabular-nums text-[#14171c] sm:text-sm">
                  {entry.reading}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onAskAboutActivity(
                      `Tell me about my ${entry.category.toLowerCase()} reading: ${entry.reading}`,
                    )
                  }
                  className="viora-chip-white whitespace-nowrap rounded-full px-3 py-1.5 text-[11px] font-semibold text-[#14171c] transition-transform hover:-translate-y-0.5 sm:text-xs"
                >
                  Ask Viora
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <div className="viora-frost flex items-center justify-between rounded-full px-3 py-2">
        <button
          type="button"
          onClick={() => setPage((p) => Math.max(0, p - 1))}
          disabled={paged.page === 0}
          aria-label="Previous activity page"
          className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-[#14171c] transition-opacity disabled:opacity-40"
        >
          <ArrowLeftIcon className="h-3 w-3" />
          <span>Back</span>
        </button>

        <span className="text-xs font-semibold text-[#68727c]">
          Page {paged.page + 1} of {paged.totalPages} · {filtered.length} entries
        </span>

        <button
          type="button"
          onClick={() => setPage((p) => Math.min(paged.totalPages - 1, p + 1))}
          disabled={paged.page >= paged.totalPages - 1}
          aria-label="Next activity page"
          className="inline-flex items-center gap-1.5 rounded-full bg-[#0e1116] px-3.5 py-1.5 text-xs font-semibold text-white transition-opacity disabled:opacity-40"
        >
          <span>Next</span>
          <ArrowRightIcon className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}
