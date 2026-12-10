import { useEffect, useState } from "react";
import { paginateSlice } from "../lib/routes";
import type { CareBooking, CareSpecialist, ConsultType } from "../lib/types";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ChatBubbleIcon,
  HeroPulseSvg,
  PlusIcon,
  SparkleIcon,
  StethoscopeIcon,
  TripleChevronIcon,
} from "./VioraIcons";

const CONSULT_TYPES: ConsultType[] = ["Video Visit", "In-Person", "Messaging"];

interface CareViewProps {
  specialists: CareSpecialist[];
  bookings: CareBooking[];
  healthScore: number;
  onCreateBooking: (input: {
    specialistId: string;
    consultType: ConsultType;
    slotId: string;
    reason: string;
    includeReport: boolean;
  }) => Promise<CareBooking>;
  onCancelBooking: (bookingId: string) => Promise<void>;
  onStartDoctorMatch: (prompt?: string) => void;
}

export function CareView({
  specialists,
  bookings,
  healthScore,
  onCreateBooking,
  onCancelBooking,
  onStartDoctorMatch,
}: CareViewProps) {
  const [imgError, setImgError] = useState(false);
  const [step, setStep] = useState<0 | 1 | 2 | 3>(0);
  const [docIndex, setDocIndex] = useState(0);
  const [consultType, setConsultType] = useState<ConsultType>("Video Visit");
  const [selectedSlotId, setSelectedSlotId] = useState<string>("");
  const [reason, setReason] = useState("Review weekly sleep and cardiovascular report");
  const [includeReport, setIncludeReport] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [latestBooking, setLatestBooking] = useState<CareBooking | null>(null);
  const [bookingsPage, setBookingsPage] = useState(0);

  const selectedDoc = specialists[docIndex] ?? specialists[0];
  const activeBookings = bookings.filter((b) => b.status === "Confirmed");
  const pagedBookings = paginateSlice(bookings, bookingsPage, 2);

  useEffect(() => {
    if (!selectedDoc) return;
    const firstOpen = selectedDoc.slots.find((s) => !s.booked) ?? selectedDoc.slots[0];
    if (firstOpen && (!selectedSlotId || !selectedDoc.slots.some((s) => s.id === selectedSlotId && !s.booked))) {
      setSelectedSlotId(firstOpen.id);
    }
  }, [selectedDoc, selectedSlotId]);

  const handleBookSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDoc) return;
    const chosenSlot =
      selectedDoc.slots.find((s) => s.id === selectedSlotId && !s.booked) ??
      selectedDoc.slots.find((s) => !s.booked);
    if (!chosenSlot) {
      setBookingError("No open slots left for this doctor. Pick another specialist.");
      return;
    }
    if (!reason.trim()) {
      setBookingError("Please describe what you want the doctor to review.");
      return;
    }
    setSubmitting(true);
    setBookingError(null);
    try {
      const created = await onCreateBooking({
        specialistId: selectedDoc.id,
        consultType,
        slotId: chosenSlot.id,
        reason: reason.trim(),
        includeReport,
      });
      setLatestBooking(created);
    } catch (err) {
      setBookingError(err instanceof Error ? err.message : "Could not book consultation.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (id: string) => {
    setCancellingId(id);
    try {
      await onCancelBooking(id);
    } finally {
      setCancellingId(null);
    }
  };

  const nextOpenSlot = selectedDoc?.slots.find((s) => !s.booked) ?? selectedDoc?.slots[0];
  const activeSlotLabel =
    selectedDoc?.slots.find((s) => s.id === selectedSlotId)?.label ?? nextOpenSlot?.label ?? "Next open";

  return (
    <div className="flex h-full min-h-0 flex-col justify-between gap-2.5 pb-0.5 sm:gap-3">
      <div role="status" className="shrink-0 rounded-2xl border border-amber-200 bg-amber-50 px-3 py-2 text-[10px] leading-relaxed text-amber-900 sm:text-xs">
        <strong>Preview only:</strong> Provider profiles and appointment slots are sample data. No real Rwanda clinics are connected, and requests here are not sent to a healthcare provider.
      </div>
      {step === 0 && (
        <section className="viora-frost grid flex-1 min-h-0 grid-cols-1 items-center overflow-hidden rounded-[28px] lg:grid-cols-[1.15fr_0.85fr]">
          <div className="flex flex-col justify-center gap-3.5 p-4 sm:gap-4 sm:p-8">
            <div>
              <ul className="flex w-full items-center justify-between gap-2" aria-label="Highlights">
                <li className="viora-chip-white whitespace-nowrap rounded-full px-3 py-1 text-[10px] font-semibold text-[#14171c]">
                  Smart Care
                </li>
                <li className="viora-chip-white whitespace-nowrap rounded-full px-3 py-1 text-[10px] font-semibold text-[#14171c]">
                  Care Navigation
                </li>
                <li className="viora-chip-white whitespace-nowrap rounded-full px-3 py-1 text-[10px] font-semibold text-[#14171c]">
                  AI Health
                </li>
              </ul>

              <h1 className="mt-3 max-w-lg text-2xl font-extrabold leading-[1.12] tracking-tight text-[#14171c] sm:mt-4 sm:text-3xl [text-wrap:balance]">
                Explore Your Care Options
              </h1>
              <p className="mt-2 max-w-md text-xs leading-relaxed text-[#68727c] sm:text-sm">
                Explore a demonstration of care discovery and appointment requests. Connect with a verified clinic directly for real medical care.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="flex h-11 items-center gap-2.5 rounded-full bg-[#0e1116] p-1.5 pr-4 text-white shadow-[0_12px_26px_rgba(14,17,22,0.28)] transition-transform hover:-translate-y-0.5 whitespace-nowrap shrink-0"
              >
                <span className="grid h-8 w-8 place-items-center rounded-full bg-white text-[#0e1116]">
                  <PlusIcon className="h-3.5 w-3.5" />
                </span>
                <span className="text-xs font-bold">AI Recommended Match</span>
                <TripleChevronIcon className="h-3 w-6 opacity-85" />
              </button>

              <button
                type="button"
                onClick={() => setStep(3)}
                className="viora-chip-white inline-flex items-center gap-1.5 rounded-full px-3.5 py-2.5 text-xs font-semibold text-[#14171c] transition-transform hover:-translate-y-0.5 whitespace-nowrap shrink-0"
              >
                <span>My Consultations ({activeBookings.length})</span>
              </button>

              <button
                type="button"
                onClick={() => onStartDoctorMatch("Recommend the right doctor based on my health score")}
                className="viora-chip-white hidden items-center gap-2 rounded-full px-3.5 py-2.5 text-xs font-semibold text-[#14171c] transition-transform hover:-translate-y-0.5 whitespace-nowrap shrink-0 sm:inline-flex"
              >
                <ChatBubbleIcon className="h-[18px] w-[18px]" />
                <span>Expert Advice</span>
              </button>
            </div>
          </div>

          <div className="relative h-40 overflow-hidden sm:h-56 lg:h-full">
            {!imgError ? (
              <img
                src="/assets/doctor.jpg"
                alt="Smiling doctor in a white coat with a stethoscope, holding a tablet"
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="viora-hero-photo h-full w-full object-cover object-[50%_15%]"
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-2 text-[#4f5861]">
                <StethoscopeIcon className="h-10 w-10 text-[#35b7cc]" />
                <span className="text-xs font-semibold">Viora Care Network</span>
              </div>
            )}
            <HeroPulseSvg className="pointer-events-none absolute right-4 top-6 w-24 drop-shadow-[0_2px_6px_rgba(53,183,204,0.35)] sm:w-28" />
            <span className="viora-frost absolute bottom-3 left-4 inline-flex -rotate-3 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-semibold text-[#14171c]">
              <ChatBubbleIcon className="h-4 w-4" />
              Expert Advice
            </span>
          </div>
        </section>
      )}

      {step === 1 && selectedDoc && (
        <section className="flex flex-1 min-h-0 flex-col justify-between gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-[#14171c] sm:text-2xl">
Sample Provider Profiles
              </h1>
              <p className="text-[11px] text-[#68727c] sm:text-xs">
                Sample profile {docIndex + 1} of {specialists.length} · App score {healthScore}/100 is informational only
              </p>
            </div>

            <button
              type="button"
              onClick={() => setStep(3)}
              className="rounded-full bg-[#e3f6e9] px-3 py-1 text-[11px] font-bold text-[#2fae5b]"
            >
              {activeBookings.length} booked · View schedule
            </button>
          </div>

          <div className="flex flex-1 min-h-0 items-center">
            <article className="viora-frost flex w-full flex-col gap-4 rounded-[26px] p-4 sm:gap-5 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0e1116] px-3 py-1 text-[11px] font-bold text-white">
                    <SparkleIcon className="h-3.5 w-3.5" fill="#35b7cc" />
                    {selectedDoc.recommended ? "AI Recommended" : "Specialist"} · {selectedDoc.matchScore}% Match
                  </span>
                  <span className="viora-chip-white rounded-full px-3 py-1 text-[11px] font-semibold text-[#14171c]">
                    {selectedDoc.specialty}
                  </span>
                </div>
                <span className="text-[11px] font-semibold text-[#2fae5b] sm:text-xs">
                  {selectedDoc.slots.filter((s) => !s.booked).length} open slots
                </span>
              </div>

              <div>
                <h2 className="text-xl font-extrabold tracking-tight text-[#14171c] sm:text-3xl">
                  {selectedDoc.name}
                </h2>
                <p className="mt-1.5 text-xs font-semibold text-[#2b6f7c] sm:text-sm">
                  {selectedDoc.matchReason}
                </p>
                <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-[#4f5861] sm:text-sm">
                  {selectedDoc.summary}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2 sm:gap-3">
                <div className="rounded-2xl bg-white/75 px-3 py-2.5 sm:px-4 sm:py-3">
                  <p className="text-[10px] font-semibold text-[#68727c] sm:text-[11px]">Earliest Slot</p>
                  <p className="mt-0.5 truncate text-xs font-extrabold text-[#14171c] sm:text-sm">
                    {nextOpenSlot ? nextOpenSlot.label : "Unavailable"}
                  </p>
                </div>
                <div className="rounded-2xl bg-white/75 px-3 py-2.5 sm:px-4 sm:py-3">
                  <p className="text-[10px] font-semibold text-[#68727c] sm:text-[11px]">Health Match</p>
                  <p className="mt-0.5 text-xs font-extrabold text-[#14171c] sm:text-sm">
                    {selectedDoc.matchScore}% Fit
                  </p>
                </div>
                <div className="rounded-2xl bg-white/75 px-3 py-2.5 sm:px-4 sm:py-3">
                  <p className="text-[10px] font-semibold text-[#68727c] sm:text-[11px]">Visit Options</p>
                  <p className="mt-0.5 truncate text-xs font-extrabold text-[#14171c] sm:text-sm">
                    Video · Clinic
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                {specialists.map((doc, idx) => (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => setDocIndex(idx)}
                    aria-label={`Select ${doc.name}`}
                    className={`rounded-full px-3 py-1.5 text-[11px] font-semibold transition-all sm:text-xs ${
                      idx === docIndex
                        ? "bg-[#0e1116] text-white"
                        : "viora-chip-white text-[#14171c]"
                    }`}
                  >
                    {doc.name.split(",")[0]} · {doc.matchScore}%
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/60 pt-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setDocIndex((i) => (i - 1 + specialists.length) % specialists.length)
                    }
                    className="viora-chip-white inline-flex items-center gap-1 rounded-full px-3 py-2 text-xs font-semibold text-[#14171c]"
                  >
                    <ArrowLeftIcon className="h-3 w-3" />
                    <span>Prev Doctor</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDocIndex((i) => (i + 1) % specialists.length)}
                    className="viora-chip-white inline-flex items-center gap-1 rounded-full px-3 py-2 text-xs font-semibold text-[#14171c]"
                  >
                    <span>Next Doctor</span>
                    <ArrowRightIcon className="h-3 w-3" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setLatestBooking(null);
                    setBookingError(null);
                    setStep(2);
                  }}
                  className="inline-flex items-center gap-2 rounded-full bg-[#0e1116] px-4 py-2.5 text-xs font-bold text-white"
                >
                  <span>Book Consultation</span>
                  <ArrowRightIcon className="h-3.5 w-3.5" />
                </button>
              </div>
            </article>
          </div>
        </section>
      )}

      {step === 2 && selectedDoc && (
        <section className="flex flex-1 min-h-0 flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-[#14171c] sm:text-2xl">
                Book Consultation
              </h1>
              <p className="text-[11px] text-[#68727c] sm:text-xs">
                <strong className="text-[#14171c]">{selectedDoc.name}</strong> · {selectedDoc.matchScore}% AI Match
              </p>
            </div>
            <button
              type="button"
              onClick={() => setStep(3)}
              className="viora-chip-white rounded-full px-3 py-1.5 text-[11px] font-semibold text-[#14171c]"
            >
              My Bookings ({activeBookings.length})
            </button>
          </div>

          <div className="flex flex-1 min-h-0 items-center">
            <div className="grid w-full grid-cols-1 gap-3 lg:grid-cols-[1.4fr_0.8fr]">
              <div className="viora-frost flex flex-col justify-between rounded-[24px] p-4 sm:p-6">
                {latestBooking ? (
                  <div className="flex flex-col items-start justify-center gap-3 py-2">
                    <span className="rounded-full bg-[#e3f6e9] px-3 py-1 text-xs font-bold text-[#2fae5b]">
                      {latestBooking.status} · {latestBooking.consultType} · {latestBooking.slotLabel}
                    </span>
                    <h2 className="text-xl font-extrabold text-[#14171c]">
                      Demo Request Saved for {latestBooking.specialistName}
                    </h2>
                    <p className="text-xs leading-relaxed text-[#4f5861] sm:text-sm">
                      Reason: &ldquo;{latestBooking.reason}&rdquo;.{" "}
                      {latestBooking.includeReport
                        ? "Your Viora health score & metrics report is attached."
                        : "No health report attached."}
                    </p>
                    <div className="mt-1 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setStep(3)}
                        className="rounded-full bg-[#0e1116] px-4 py-2 text-xs font-bold text-white"
                      >
                        View My Consultations
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onStartDoctorMatch(
                            `Prepare consultation questions for ${latestBooking.specialistName} on ${latestBooking.slotLabel}`,
                          )
                        }
                        className="viora-chip-white rounded-full px-4 py-2 text-xs font-semibold text-[#14171c]"
                      >
                        Prepare Questions with Viora AI
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleBookSubmit} className="flex flex-col gap-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-[#14171c] sm:text-xs">
                        Visit Type
                      </span>
                      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Consultation type">
                        {CONSULT_TYPES.map((type) => (
                          <button
                            key={type}
                            type="button"
                            onClick={() => setConsultType(type)}
                            aria-pressed={consultType === type}
                            className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                              consultType === type
                                ? "bg-[#0e1116] text-white"
                                : "viora-chip-white text-[#14171c]"
                            }`}
                          >
                            {type}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className="text-[11px] font-bold text-[#14171c] sm:text-xs">
                        Available Date &amp; Time Slots
                      </span>
                      <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                        {selectedDoc.slots.map((slot) => {
                          const active = selectedSlotId === slot.id && !slot.booked;
                          return (
                            <button
                              key={slot.id}
                              type="button"
                              disabled={Boolean(slot.booked)}
                              onClick={() => setSelectedSlotId(slot.id)}
                              className={`rounded-2xl px-2.5 py-2 text-[11px] font-semibold transition-all ${
                                slot.booked
                                  ? "bg-white/40 text-[#9aa4ad] line-through"
                                  : active
                                    ? "bg-[#0e1116] text-white shadow-sm"
                                    : "viora-chip-white text-[#14171c]"
                              }`}
                            >
                              {slot.booked ? `${slot.label} (Booked)` : slot.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <label className="block text-[11px] font-bold text-[#14171c] sm:text-xs">
                      Reason or Symptoms
                      <input
                        type="text"
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder="Describe symptoms or questions for the clinician..."
                        className="mt-1 w-full rounded-full border border-white/80 bg-white/80 px-4 py-2 text-xs font-medium text-[#14171c] placeholder:text-[#68727c] focus:outline-none"
                      />
                    </label>

                    <label className="inline-flex cursor-pointer items-center gap-2 text-[11px] font-semibold text-[#14171c] sm:text-xs">
                      <input
                        type="checkbox"
                        checked={includeReport}
                        onChange={(e) => setIncludeReport(e.target.checked)}
                        className="h-4 w-4 rounded accent-[#0e1116]"
                      />
                      <span>Attach Viora health score ({healthScore}/100) &amp; vitals report</span>
                    </label>

                    {bookingError && (
                      <p className="text-xs font-semibold text-[#b23b3b]">{bookingError}</p>
                    )}

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        className="viora-chip-white rounded-full px-3.5 py-2 text-xs font-semibold text-[#14171c]"
                      >
                        Change Doctor
                      </button>
                      <button
                        type="submit"
                        disabled={submitting}
                        className="rounded-full bg-[#0e1116] px-5 py-2 text-xs font-bold text-white disabled:opacity-50"
                      >
                        {submitting ? "Booking..." : "Confirm Consultation"}
                      </button>
                    </div>
                  </form>
                )}
              </div>

              <aside className="viora-frost hidden flex-col justify-between rounded-[24px] p-5 lg:flex">
                <div className="space-y-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0e1116] px-3 py-1 text-[11px] font-bold text-white">
                    <SparkleIcon className="h-3.5 w-3.5" fill="#35b7cc" />
                    AI Match Summary
                  </span>
                  <div>
                    <h2 className="text-lg font-extrabold text-[#14171c]">{selectedDoc.name}</h2>
                    <p className="text-xs font-semibold text-[#2b6f7c]">{selectedDoc.specialty}</p>
                  </div>
                  <p className="text-xs leading-relaxed text-[#4f5861]">{selectedDoc.matchReason}</p>
                </div>

                <div className="mt-4 space-y-2 border-t border-white/60 pt-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[#68727c]">Format</span>
                    <span className="font-bold text-[#14171c]">{consultType}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#68727c]">Selected Time</span>
                    <span className="font-bold text-[#14171c]">{activeSlotLabel}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#68727c]">Health Report</span>
                    <span className="font-bold text-[#2fae5b]">
                      {includeReport ? `Attached (${healthScore}/100)` : "Not attached"}
                    </span>
                  </div>
                </div>
              </aside>
            </div>
          </div>
        </section>
      )}

      {step === 3 && (
        <section className="flex flex-1 min-h-0 flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-[#14171c] sm:text-2xl">
                My Consultations
              </h1>
              <p className="text-[11px] text-[#68727c] sm:text-xs">
                {activeBookings.length} confirmed · {bookings.length} total bookings
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setLatestBooking(null);
                setStep(1);
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#0e1116] px-3.5 py-2 text-xs font-bold text-white"
            >
              <PlusIcon className="h-3.5 w-3.5" />
              <span>Book New</span>
            </button>
          </div>

          {pagedBookings.items.length === 0 ? (
            <div className="viora-frost flex flex-1 flex-col items-center justify-center rounded-[24px] p-6 text-center">
              <p className="text-sm font-bold text-[#14171c]">No consultations scheduled yet.</p>
              <p className="mt-1 text-xs text-[#68727c]">
                These sample profiles and time slots are for preview only; they do not represent real clinicians or availability.
              </p>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="mt-4 rounded-full bg-[#0e1116] px-4 py-2 text-xs font-bold text-white"
              >
                Browse AI Recommended Doctors
              </button>
            </div>
          ) : (
            <div className="flex flex-1 min-h-0 flex-col justify-between gap-2.5">
              <div className="flex flex-1 min-h-0 flex-col justify-center gap-2.5">
                {pagedBookings.items.map((item) => (
                  <article
                    key={item.id}
                    className="viora-frost flex flex-wrap items-center justify-between gap-3 rounded-[22px] p-4"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            item.status === "Confirmed"
                              ? "bg-[#e3f6e9] text-[#2fae5b]"
                              : "bg-[#fdeeee] text-[#b23b3b]"
                          }`}
                        >
                          {item.status}
                        </span>
                        <span className="text-[11px] font-semibold text-[#14171c]">
                          {item.consultType} · {item.slotLabel}
                        </span>
                      </div>
                      <h2 className="mt-1 truncate text-sm font-extrabold text-[#14171c]">
                        {item.specialistName} ({item.specialty})
                      </h2>
                      <p className="mt-0.5 truncate text-xs text-[#68727c]">{item.reason}</p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {item.status === "Confirmed" ? (
                        <button
                          type="button"
                          disabled={cancellingId === item.id}
                          onClick={() => handleCancel(item.id)}
                          className="viora-chip-white rounded-full px-3.5 py-1.5 text-xs font-semibold text-[#b23b3b] transition-transform hover:-translate-y-0.5 disabled:opacity-50"
                        >
                          {cancellingId === item.id ? "Cancelling..." : "Cancel"}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            const matchedIdx = specialists.findIndex((s) => s.id === item.specialistId);
                            if (matchedIdx >= 0) setDocIndex(matchedIdx);
                            setLatestBooking(null);
                            setBookingError(null);
                            setStep(2);
                          }}
                          className="viora-chip-white rounded-full px-3.5 py-1.5 text-xs font-semibold text-[#14171c] transition-transform hover:-translate-y-0.5"
                        >
                          Rebook
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>

              {pagedBookings.totalPages > 1 && (
                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    disabled={pagedBookings.page === 0}
                    onClick={() => setBookingsPage((p) => Math.max(0, p - 1))}
                    className="viora-chip-white rounded-full px-3 py-1 text-xs font-semibold disabled:opacity-40"
                  >
                    Prev Page
                  </button>
                  <span className="text-xs font-semibold text-[#68727c]">
                    {pagedBookings.page + 1} / {pagedBookings.totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={pagedBookings.page >= pagedBookings.totalPages - 1}
                    onClick={() => setBookingsPage((p) => Math.min(pagedBookings.totalPages - 1, p + 1))}
                    className="viora-chip-white rounded-full px-3 py-1 text-xs font-semibold disabled:opacity-40"
                  >
                    Next Page
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      <div className="viora-frost flex items-center justify-between rounded-full px-3 py-1.5 sm:py-2">
        <button
          type="button"
          onClick={() => setStep((s) => (s > 0 ? ((s - 1) as 0 | 1 | 2 | 3) : 0))}
          disabled={step === 0}
          aria-label="Previous care step"
          className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-[#14171c] transition-opacity disabled:opacity-40"
        >
          <ArrowLeftIcon className="h-3 w-3" />
          <span>Back</span>
        </button>

        <span className="text-[11px] font-semibold text-[#68727c] sm:text-xs">
          Step {step + 1} of 4 ·{" "}
          {step === 0
            ? "Overview"
            : step === 1
              ? "AI Doctors"
              : step === 2
                ? "Book Slot"
                : "My Consultations"}
        </span>

        <button
          type="button"
          onClick={() => setStep((s) => (s < 3 ? ((s + 1) as 0 | 1 | 2 | 3) : 3))}
          disabled={step === 3}
          aria-label="Next care step"
          className="inline-flex items-center gap-1.5 rounded-full bg-[#0e1116] px-3.5 py-1.5 text-xs font-semibold text-white transition-opacity disabled:opacity-40"
        >
          <span>Next</span>
          <ArrowRightIcon className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}
