import { useEffect, useRef, useState } from "react";
import type { ChatMessage, ConnectionMode } from "../lib/types";
import { VioraOrb } from "./VioraOrb";
import {
  ArrowLeftIcon,
  ArrowUpIcon,
  MicIcon,
  MoreDotsIcon,
  PlusIcon,
  SparkleIcon,
} from "./VioraIcons";

const SUGGESTED_PROMPTS = [
  "Why I am tired?",
  "Explain my report",
  "Check a symptom",
];

interface VioraChatPanelProps {
  messages: ChatMessage[];
  isStreaming: boolean;
  mode: ConnectionMode;
  onSendMessage: (text: string) => void;
  onResetChat: () => void;
  onBack: () => void;
  onOpenOnboarding?: () => void;
  focusTrigger?: number;
  variant?: "docked" | "full";
}

export function VioraChatPanel({
  messages,
  isStreaming,
  mode,
  onSendMessage,
  onResetChat,
  onBack,
  onOpenOnboarding,
  focusTrigger = 0,
  variant = "docked",
}: VioraChatPanelProps) {
  const [draft, setDraft] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [showPrompts, setShowPrompts] = useState(false);
  const [listening, setListening] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const hasConversation = messages.length > 0;

  useEffect(() => {
    if (focusTrigger > 0) {
      inputRef.current?.focus();
    }
  }, [focusTrigger]);

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [messages, isStreaming]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = draft.trim();
    if (!clean || isStreaming) return;
    onSendMessage(clean);
    setDraft("");
    setShowPrompts(false);
  };

  const handleVoiceClick = () => {
    type SpeechWindow = Window & {
      SpeechRecognition?: new () => {
        lang: string;
        onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onend: (() => void) | null;
        onerror: (() => void) | null;
        start: () => void;
      };
      webkitSpeechRecognition?: SpeechWindow["SpeechRecognition"];
    };
    const w = window as SpeechWindow;
    const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (SpeechRec) {
      try {
        const rec = new SpeechRec();
        rec.lang = "en-US";
        setListening(true);
        rec.onresult = (ev) => {
          const transcript = ev.results?.[0]?.[0]?.transcript;
          if (transcript) setDraft(transcript);
        };
        rec.onend = () => setListening(false);
        rec.onerror = () => setListening(false);
        rec.start();
        return;
      } catch {
        setListening(false);
      }
    }
    setDraft((prev) => prev || "Why I am tired?");
    inputRef.current?.focus();
  };

  return (
    <section
      aria-label="Viora AI chat"
      className={`viora-bg-chat relative flex flex-col overflow-hidden rounded-[26px] border border-white/75 p-4 shadow-[0_20px_44px_-16px_rgba(30,42,50,0.2)] sm:rounded-[28px] sm:p-5 ${
        variant === "full"
          ? "h-full min-h-0"
          : "h-[min(560px,calc(100dvh-165px))]"
      }`}
    >
      <header className="relative flex shrink-0 items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back"
          className="viora-frost grid h-[36px] w-[36px] place-items-center rounded-full text-[#14171c] transition-transform hover:scale-105"
        >
          <ArrowLeftIcon className="h-4 w-4" />
        </button>

        <h2 className="flex items-center gap-1.5 text-sm font-bold tracking-tight text-[#14171c]">
          <span>Viora AI</span>
          <span
            title={mode === "live" ? "Viora AI is ready" : "Viora AI is temporarily unavailable"}
            className={`inline-block h-1.5 w-1.5 rounded-full ${
              mode === "live"
                ? "bg-[#2fae5b] shadow-[0_0_5px_rgba(47,174,91,0.6)]"
                : "bg-[#9aa4ad]"
            }`}
          />
        </h2>

        <button
          type="button"
          onClick={() => setMenuOpen((o) => !o)}
          aria-label="More options"
          aria-expanded={menuOpen}
          className="viora-frost grid h-[36px] w-[36px] place-items-center rounded-full text-[#14171c] transition-transform hover:scale-105"
        >
          <MoreDotsIcon className="h-4 w-4" />
        </button>

        {menuOpen && (
          <div
            role="menu"
            className="viora-chip-white absolute right-0 top-10 z-20 w-44 rounded-2xl p-1.5 text-xs"
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onResetChat();
                setMenuOpen(false);
              }}
              className="w-full rounded-xl px-3 py-2 text-left font-semibold text-[#14171c] hover:bg-[#eef2f4]"
            >
              Clear conversation
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setShowPrompts((s) => !s);
                setMenuOpen(false);
              }}
              className="w-full rounded-xl px-3 py-2 text-left font-semibold text-[#14171c] hover:bg-[#eef2f4]"
            >
              Toggle quick prompts
            </button>
            {onOpenOnboarding && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onOpenOnboarding();
                  setMenuOpen(false);
                }}
                className="w-full rounded-xl px-3 py-2 text-left font-semibold text-[#14171c] hover:bg-[#eef2f4]"
              >
                Doctor matching intro
              </button>
            )}
          </div>
        )}
      </header>

      <div className="flex shrink-0 justify-center pt-1.5">
        <VioraOrb compact={hasConversation} size={variant === "full" ? "md" : "md"} />
      </div>

      <div
        ref={logRef}
        aria-live="polite"
        className="mt-2 flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto pr-1"
      >
        <article className="viora-frost flex shrink-0 gap-2.5 rounded-[20px] p-3">
          <span className="grid h-[38px] w-[38px] shrink-0 place-items-center rounded-xl bg-[#0e1116] text-white">
            <SparkleIcon className="h-5 w-5" />
          </span>
          <div>
            <span className="text-xs font-bold text-[#14171c]">Viora</span>
            <p className="mt-0.5 text-[11.5px] leading-relaxed text-[#68727c]">
              Hi Peterson — I&apos;m Viora. How can I help with your health today?
            </p>
          </div>
        </article>

        {messages.map((msg) => {
          if (msg.sender === "user") {
            return (
              <div
                key={msg.id}
                className="max-w-[82%] self-end rounded-[18px] rounded-br-[6px] bg-[#0e1116] px-3.5 py-2.5 text-xs leading-relaxed text-white"
              >
                {msg.text}
              </div>
            );
          }
          if (msg.sender === "error") {
            return (
              <div
                key={msg.id}
                className="flex items-center justify-between gap-2 self-start rounded-[18px] rounded-bl-[6px] border border-[#f6d5d5] bg-[#fdeeee] px-3.5 py-2.5 text-xs text-[#b23b3b]"
              >
                <span>{msg.text}</span>
                {msg.retryText && (
                  <button
                    type="button"
                    onClick={() => onSendMessage(msg.retryText!)}
                    className="rounded-full bg-[#b23b3b] px-2.5 py-1 text-[10px] font-bold text-white hover:bg-[#963030]"
                  >
                    Retry
                  </button>
                )}
              </div>
            );
          }
          return (
            <div
              key={msg.id}
              className="viora-frost max-w-[85%] self-start rounded-[18px] rounded-bl-[6px] px-3.5 py-2.5 text-xs leading-relaxed text-[#14171c]"
            >
              {msg.text}
            </div>
          );
        })}

        {isStreaming && messages[messages.length - 1]?.sender !== "viora" && (
          <div
            aria-label="Viora is typing"
            className="viora-frost inline-flex items-center gap-1 self-start rounded-[18px] rounded-bl-[6px] px-3.5 py-3"
          >
            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#68727c]" />
            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#68727c] [animation-delay:150ms]" />
            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#68727c] [animation-delay:300ms]" />
          </div>
        )}
      </div>

      {(!hasConversation || showPrompts) && (
        <div className="mt-2 shrink-0 space-y-1.5">
          <div className="flex flex-wrap gap-2">
            {SUGGESTED_PROMPTS.slice(0, 2).map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => {
                  onSendMessage(prompt);
                  setShowPrompts(false);
                }}
                className="viora-chip-white whitespace-nowrap rounded-full px-3 py-1.5 text-[11px] font-semibold text-[#14171c] transition-transform hover:-translate-y-0.5"
              >
                {prompt}
              </button>
            ))}
          </div>
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => {
                onSendMessage(SUGGESTED_PROMPTS[2]);
                setShowPrompts(false);
              }}
              className="px-3 py-1 text-[11px] font-medium text-[#68727c] transition-colors hover:text-[#14171c]"
            >
              {SUGGESTED_PROMPTS[2]}
            </button>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-2.5 flex shrink-0 items-center gap-2 pt-1">
        <div className="viora-frost flex min-w-0 flex-1 items-center gap-2.5 rounded-full px-3.5 py-2.5 text-[#68727c]">
          <button
            type="button"
            onClick={() => setShowPrompts((s) => !s)}
            aria-label="Toggle quick prompts"
            className="shrink-0 text-[#68727c] hover:text-[#14171c]"
          >
            <PlusIcon className="h-5 w-5" />
          </button>
          <input
            ref={inputRef}
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Ask about your health..."
            aria-label="Ask about your health"
            disabled={isStreaming}
            className="min-w-0 flex-1 bg-transparent text-xs text-[#14171c] placeholder:text-[#68727c] focus:outline-none"
          />
          <button
            type="button"
            onClick={handleVoiceClick}
            aria-label="Voice input"
            className={`shrink-0 transition-colors ${
              listening ? "text-[#35b7cc]" : "text-[#68727c] hover:text-[#14171c]"
            }`}
          >
            <MicIcon className="h-5 w-5" />
          </button>
        </div>

        <button
          type="submit"
          disabled={isStreaming}
          aria-label="Send message"
          className="grid h-[44px] w-[44px] shrink-0 place-items-center rounded-full bg-[#0e1116] text-white shadow-[0_8px_18px_rgba(14,17,22,0.28)] transition-transform hover:scale-105 disabled:opacity-50"
        >
          <ArrowUpIcon className="h-5 w-5" />
        </button>
      </form>
    </section>
  );
}
