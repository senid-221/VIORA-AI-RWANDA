import { useEffect, useRef, useState } from "react";
import {
  GoogleAuthProvider,
  RecaptchaVerifier,
  getRedirectResult,
  signInWithPhoneNumber,
  signInWithPopup,
  signInWithRedirect,
  type ConfirmationResult,
} from "firebase/auth";
import { firebaseAuth, isFirebaseConfigured } from "../lib/firebase";

interface AuthViewProps {
  onBack: () => void;
}

export function AuthView({ onBack }: AuthViewProps) {
  const [phone, setPhone] = useState("+250 ");
  const [passcode, setPasscode] = useState("");
  const [confirmation, setConfirmation] = useState<ConfirmationResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const recaptcha = useRef<RecaptchaVerifier | null>(null);

  useEffect(() => {
    if (firebaseAuth) {
      void getRedirectResult(firebaseAuth).catch((err) => {
        setError(err instanceof Error ? err.message : "Google sign-in could not be completed.");
      });
    }
    return () => {
      recaptcha.current?.clear();
      recaptcha.current = null;
    };
  }, []);

  const continueWithGoogle = async () => {
    if (!firebaseAuth) return;
    setBusy(true);
    setError("");
    try {
      const provider = new GoogleAuthProvider();
      if (window.matchMedia("(max-width: 767px)").matches) {
        await signInWithRedirect(firebaseAuth, provider);
      } else {
        await signInWithPopup(firebaseAuth, provider);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google sign-in failed. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const sendPasscode = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!firebaseAuth) return;
    const normalized = phone.replace(/[\s()-]/g, "");
    if (!/^\+[1-9]\d{7,14}$/.test(normalized)) {
      setError("Enter a valid phone number with country code, for example +250 7XX XXX XXX.");
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (!recaptcha.current) {
        recaptcha.current = new RecaptchaVerifier(firebaseAuth, "viora-recaptcha", {
          size: "invisible",
        });
      }
      const result = await signInWithPhoneNumber(firebaseAuth, normalized, recaptcha.current);
      setConfirmation(result);
      setNotice("A 6-digit SMS passcode has been sent to your phone.");
    } catch (err) {
      recaptcha.current?.clear();
      recaptcha.current = null;
      setError(err instanceof Error ? err.message : "Could not send the SMS passcode. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const verifyPasscode = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!confirmation) return;
    if (!/^\d{6}$/.test(passcode)) {
      setError("Enter the 6-digit passcode from your SMS.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await confirmation.confirm(passcode);
    } catch {
      setError("That passcode is invalid or expired. Request a new one and try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="viora-bg-onboarding flex min-h-dvh items-center justify-center overflow-y-auto p-4 sm:p-8">
      <section className="viora-frost w-full max-w-[440px] rounded-[30px] p-6 shadow-[0_24px_60px_rgba(30,42,50,0.16)] sm:p-8">
        <button type="button" onClick={onBack} className="mb-6 text-sm font-semibold text-[#68727c] hover:text-[#14171c]">
          ← Back
        </button>
        <div className="mb-6">
          <p className="text-sm font-bold text-[#35a9bd]">VIORA AI RWANDA</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[#14171c]">Welcome</h1>
          <p className="mt-2 text-sm leading-relaxed text-[#68727c]">
            Sign in securely to continue to your health dashboard.
          </p>
        </div>

        {!isFirebaseConfigured ? (
          <div role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-relaxed text-amber-900">
            Authentication is not configured yet. Add the Firebase web app settings from the Firebase Console to the deployment environment before sign-in can work.
          </div>
        ) : (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={continueWithGoogle}
              className="flex h-12 w-full items-center justify-center gap-3 rounded-2xl border border-[#dfe6e8] bg-white font-semibold text-[#14171c] transition hover:bg-[#f7fafb] disabled:opacity-60"
            >
              <span className="text-lg font-extrabold text-[#4285F4]">G</span>
              Continue with Google
            </button>

            <div className="my-5 flex items-center gap-3 text-xs text-[#879198]">
              <span className="h-px flex-1 bg-[#dce4e6]" />
              OR CONTINUE WITH PHONE
              <span className="h-px flex-1 bg-[#dce4e6]" />
            </div>

            {!confirmation ? (
              <form onSubmit={sendPasscode} className="space-y-3">
                <label className="block text-xs font-bold text-[#4f5861]" htmlFor="viora-phone">Phone number</label>
                <input
                  id="viora-phone"
                  type="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  placeholder="+250 7XX XXX XXX"
                  className="h-12 w-full rounded-2xl border border-[#dfe6e8] bg-white px-4 text-sm text-[#14171c] outline-none focus:border-[#35b7cc]"
                />
                <button type="submit" disabled={busy} className="h-12 w-full rounded-2xl bg-[#0e1116] font-bold text-white transition hover:bg-[#26313a] disabled:opacity-60">
                  {busy ? "Sending passcode…" : "Send SMS passcode"}
                </button>
              </form>
            ) : (
              <form onSubmit={verifyPasscode} className="space-y-3">
                <label className="block text-xs font-bold text-[#4f5861]" htmlFor="viora-passcode">6-digit passcode</label>
                <input
                  id="viora-passcode"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={passcode}
                  onChange={(event) => setPasscode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="000000"
                  className="h-12 w-full rounded-2xl border border-[#dfe6e8] bg-white px-4 text-center text-xl font-bold tracking-[0.45em] text-[#14171c] outline-none focus:border-[#35b7cc]"
                />
                <button type="submit" disabled={busy} className="h-12 w-full rounded-2xl bg-[#0e1116] font-bold text-white transition hover:bg-[#26313a] disabled:opacity-60">
                  {busy ? "Verifying…" : "Verify passcode"}
                </button>
                <button type="button" disabled={busy} onClick={() => {
                  recaptcha.current?.clear();
                  recaptcha.current = null;
                  setConfirmation(null);
                  setPasscode("");
                  setNotice("");
                }} className="w-full py-2 text-sm font-semibold text-[#4f7d88]">
                  Change phone number
                </button>
              </form>
            )}
            {notice && <p role="status" className="mt-4 rounded-xl bg-[#e8f7f5] p-3 text-xs text-[#23636a]">{notice}</p>}
            {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-xs text-red-700">{error}</p>}
          </>
        )}
        <p className="mt-6 text-center text-[11px] leading-relaxed text-[#879198]">
          By continuing, you agree to use Viora for general health information, not emergency care or medical diagnosis.
        </p>
        <div id="viora-recaptcha" />
      </section>
    </div>
  );
}
