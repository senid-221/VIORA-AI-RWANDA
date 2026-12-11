import { useState } from "react";
import {
  ChatBubbleIcon,
  HeroPulseSvg,
  PlusIcon,
  StethoscopeIcon,
  TripleChevronIcon,
} from "./VioraIcons";

interface OnboardingViewProps {
  onGetStarted: () => void;
}

export function OnboardingView({ onGetStarted }: OnboardingViewProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <div className="viora-bg-onboarding flex h-dvh items-center justify-center overflow-hidden p-3 sm:p-8">
      <section
        aria-label="Viora AI Onboarding"
        className="flex max-h-[calc(100dvh-24px)] w-full max-w-[960px] flex-col justify-between overflow-hidden rounded-[32px] border border-white/75 bg-white/35 p-5 shadow-[0_30px_60px_-18px_rgba(30,42,50,0.22)] backdrop-blur-xl sm:max-h-[calc(100dvh-64px)] sm:rounded-[36px] sm:p-10"
      >
        <div className="grid min-h-0 flex-1 grid-cols-1 items-center gap-4 md:grid-cols-[1fr_1.05fr] md:gap-8">
          <div className="flex w-full flex-col items-start">
            <p className="text-base font-bold tracking-tight text-[#14171c] sm:text-lg">
              Viora AI
            </p>

            <ul className="mt-2.5 flex w-full items-center justify-between gap-2 sm:mt-4" aria-label="Highlights">
              <li className="viora-frost whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-semibold text-[#14171c] sm:px-3.5 sm:py-1.5 sm:text-xs">
                Smart Care
              </li>
              <li className="viora-frost whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-semibold text-[#14171c] sm:px-3.5 sm:py-1.5 sm:text-xs">
                Care Guidance
              </li>
              <li className="viora-frost whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-semibold text-[#14171c] sm:px-3.5 sm:py-1.5 sm:text-xs">
                AI Health
              </li>
            </ul>

            <h1 className="mt-3.5 text-2xl font-extrabold leading-[1.12] tracking-tight text-[#14171c] sm:mt-6 sm:text-4xl [text-wrap:balance]">
              Your Health, Supported by AI
            </h1>

            <p className="mt-2 max-w-md text-xs leading-relaxed text-[#68727c] sm:mt-3.5 sm:text-sm">
              Get health information, track everyday wellness, and explore care options. Viora AI does not replace a qualified healthcare professional.
            </p>
          </div>

          <div className="relative h-[220px] sm:h-[300px] md:h-[340px]">
            {!imgError ? (
              <img
                src="/assets/doctor.jpg"
                alt="Smiling doctor in a white coat with a stethoscope, holding a tablet"
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="viora-hero-photo h-full w-full rounded-[24px] object-cover object-[50%_12%] sm:rounded-[28px]"
              />
            ) : (
              <div className="viora-frost flex h-full w-full flex-col items-center justify-center gap-2 rounded-[24px] text-[#4f5861]">
                <StethoscopeIcon className="h-10 w-10 text-[#35b7cc]" />
                <span className="text-xs font-semibold">Viora Care Network</span>
              </div>
            )}

            <HeroPulseSvg className="pointer-events-none absolute right-3 top-6 w-24 drop-shadow-[0_2px_6px_rgba(53,183,204,0.35)] sm:top-10 sm:w-28" />

            <span className="viora-frost absolute bottom-4 left-4 inline-flex -rotate-3 items-center gap-2 rounded-full px-3.5 py-1.5 text-[11px] font-semibold text-[#14171c] sm:bottom-6 sm:left-5 sm:px-4 sm:py-2 sm:text-xs">
              <ChatBubbleIcon className="h-4 w-4" />
              Expert Advice
            </span>
          </div>
        </div>

        <div className="mt-4 flex shrink-0 justify-center pt-1 sm:mt-7">
          <button
            type="button"
            onClick={onGetStarted}
            className="flex h-[52px] w-full max-w-[320px] items-center gap-3 rounded-full bg-[#0e1116] p-1.5 pr-5 text-white shadow-[0_12px_26px_rgba(14,17,22,0.3)] transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0 sm:h-[54px]"
          >
            <span className="grid h-[40px] w-[40px] shrink-0 place-items-center rounded-full bg-white text-[#0e1116] sm:h-[42px] sm:w-[42px]">
              <PlusIcon className="h-3.5 w-3.5" />
            </span>
            <span className="flex-1 text-center text-sm font-bold tracking-wide">
              Get Started
            </span>
            <span className="opacity-85">
              <TripleChevronIcon className="h-3.5 w-7" />
            </span>
          </button>
        </div>
      </section>
    </div>
  );
}
