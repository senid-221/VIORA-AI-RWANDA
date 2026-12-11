import { useState } from "react";
import { ArrowLeft, HeartPulse } from "lucide-react";

interface AuthViewProps { onBack: () => void; }

export function AuthView({ onBack }: AuthViewProps) {
  const [mode, setMode] = useState<"login" | "signup">("signup");
  const [busy, setBusy] = useState(false);

  const continueWithGoogle = () => {
    setBusy(true);
    window.location.assign(`/api/auth/google?mode=${mode}&returnTo=${encodeURIComponent(window.location.pathname)}`);
  };

  return (
    <main className="viora-auth-shell flex min-h-dvh items-center justify-center overflow-y-auto px-4 py-8 sm:px-6">
      <section className="viora-auth-card grid w-full max-w-[960px] overflow-hidden rounded-[30px] bg-white shadow-[0_28px_90px_rgba(12,38,51,0.16)] md:min-h-[610px] md:grid-cols-[0.92fr_1.08fr]">
        <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#092f3c] p-10 text-white md:flex">
          <div className="absolute -right-24 -top-20 h-72 w-72 rounded-full bg-[#25b6c5]/25 blur-3xl" />
          <div className="absolute -bottom-28 -left-20 h-80 w-80 rounded-full bg-[#187c91]/40 blur-3xl" />
          <div className="relative z-10 flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white/12 ring-1 ring-white/20"><HeartPulse className="h-6 w-6 text-[#65dce0]" /></span>
            <span className="text-lg font-extrabold tracking-tight">VIORA <span className="font-medium text-[#80d9dc]">AI RWANDA</span></span>
          </div>
          <div className="relative z-10">
            <h1 className="max-w-sm text-[38px] font-bold leading-[1.12] tracking-[-0.04em]">Your wellbeing, in one thoughtful space.</h1>
            <p className="mt-5 max-w-sm text-sm leading-7 text-white/65">Sign in to explore your wellness dashboard, keep track of everyday habits, and access helpful health information.</p>
          </div>
          <p className="relative z-10 text-xs text-white/40">Care starts with understanding.</p>
        </aside>
        <div className="flex flex-col justify-center px-6 py-7 sm:px-12 sm:py-12">
          <button type="button" onClick={onBack} className="mb-8 inline-flex w-fit items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-slate-900"><ArrowLeft className="h-4 w-4" /> Back</button>
          <div className="mb-7 md:hidden"><div className="flex items-center gap-2 text-sm font-extrabold tracking-tight text-[#123b48]"><HeartPulse className="h-6 w-6 text-[#1ca5b3]" /> VIORA AI RWANDA</div></div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#1696a5]">{mode === "signup" ? "Create your account" : "Welcome back"}</p>
          <h2 className="mt-2 text-[32px] font-bold tracking-[-0.04em] text-[#142d38]">{mode === "signup" ? "Get started" : "Log in to Viora"}</h2>
          <p className="mt-2 text-sm leading-6 text-slate-500">{mode === "signup" ? "Create your account using Google." : "Sign in with your Google account."}</p>
          <div className="mt-8 grid grid-cols-2 rounded-2xl bg-[#f1f6f7] p-1">
            <button type="button" onClick={() => setMode("login")} className={`rounded-xl py-3 text-sm font-semibold transition ${mode === "login" ? "bg-white text-[#123b48] shadow-sm" : "text-slate-500 hover:text-slate-800"}`}>Log in</button>
            <button type="button" onClick={() => setMode("signup")} className={`rounded-xl py-3 text-sm font-semibold transition ${mode === "signup" ? "bg-white text-[#123b48] shadow-sm" : "text-slate-500 hover:text-slate-800"}`}>Sign up</button>
          </div>
          <button type="button" onClick={continueWithGoogle} disabled={busy} className="mt-6 flex h-[56px] w-full items-center justify-center gap-3 rounded-2xl border border-[#dce6e9] bg-white px-5 text-sm font-bold text-[#172e38] shadow-[0_5px_18px_rgba(16,45,56,0.05)] transition hover:-translate-y-0.5 hover:border-[#a9cbd0] hover:bg-[#fbfefe] disabled:cursor-wait disabled:opacity-60">
            <svg aria-hidden="true" viewBox="0 0 48 48" className="h-5 w-5"><path fill="#FFC107" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.7c3.9-3.6 6-8.8 6-15Z"/><path fill="#FF3D00" d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.7-5.1c-1.8 1.2-4 1.9-6.8 1.9-5.2 0-9.6-3.5-11.2-8.2H5.9v5.2A20 20 0 0 0 24 44Z"/><path fill="#4CAF50" d="M12.8 27.7a12 12 0 0 1 0-7.4v-5.2H5.9a20 20 0 0 0 0 17.8l6.9-5.2Z"/><path fill="#1976D2" d="M24 12.1c3 0 5.7 1 7.8 3.1l5.8-5.8C34.1 6.1 29.5 4 24 4A20 20 0 0 0 5.9 15.1l6.9 5.2c1.6-4.7 6-8.2 11.2-8.2Z"/></svg>
            {busy ? "Connecting to Google…" : "Continue with Google"}
          </button>
          <p className="mt-7 text-center text-[11px] leading-5 text-slate-400">By continuing, you agree to use Viora for general health information. It is not an emergency service or a substitute for professional medical care.</p>
        </div>
      </section>
    </main>
  );
}
