"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { browserSupabase } from "@/lib/supabase/browser";

type Step = "email" | "code";

/** Two-step, password-free sign-in: email, then the 6-digit code from the email. */
export function EmailCodeSignIn() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [adult, setAdult] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function sendCode(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!adult) return setError("Mindprint is for adults 18 and over for now.");
    setBusy(true);
    const { error } = await browserSupabase().auth.signInWithOtp({
      email: email.trim(),
      options: { shouldCreateUser: true, data: { adult_confirmed: true } },
    });
    setBusy(false);
    if (error) return setError(friendly(error.message));
    setStep("code");
  }

  async function checkCode(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const { error } = await browserSupabase().auth.verifyOtp({ email: email.trim(), token: code.trim(), type: "email" });
    setBusy(false);
    if (error) return setError("That code didn’t work. Check the newest email, or send a new code.");
    router.replace("/member");
    router.refresh();
  }

  const field = "min-h-13 w-full rounded-2xl border border-line-strong bg-surface px-4 text-[17px] text-ink";
  const primary = "flex min-h-13 w-full items-center justify-center rounded-full bg-ink text-[16px] font-medium text-page disabled:opacity-60";

  if (step === "code") {
    return (
      <form onSubmit={checkCode} className="flex w-full flex-col gap-3 text-left">
        <label htmlFor="code" className="text-sm text-ink-quiet">
          We emailed a 6-digit code to <strong className="text-ink">{email}</strong>
        </label>
        <input
          id="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          maxLength={6}
          required
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
          className={`${field} text-center font-mono text-2xl tracking-[0.4em]`}
          aria-describedby={error ? "signin-error" : undefined}
        />
        <button type="submit" disabled={busy || code.length !== 6} className={primary}>
          {busy ? "Checking…" : "Sign in"}
        </button>
        {error && <p id="signin-error" role="alert" className="text-sm text-ink">{error}</p>}
        <button type="button" onClick={() => { setStep("email"); setCode(""); setError(""); }} className="text-sm text-ink-quiet underline">
          Use a different email or send a new code
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={sendCode} className="flex w-full flex-col gap-3 text-left">
      <label htmlFor="email" className="text-sm text-ink-quiet">Your email</label>
      <input
        id="email"
        type="email"
        autoComplete="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className={field}
        aria-describedby={error ? "signin-error" : undefined}
      />
      <label className="flex items-start gap-3 text-sm text-ink-quiet">
        <input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} className="mt-1 size-5" />
        I’m 18 or over
      </label>
      <button type="submit" disabled={busy} className={primary}>
        {busy ? "Sending…" : "Email me a 6-digit code"}
      </button>
      {error && <p id="signin-error" role="alert" className="text-sm text-ink">{error}</p>}
    </form>
  );
}

function friendly(message: string) {
  if (/rate|seconds/i.test(message)) return "Please wait a minute before asking for another code.";
  return "We couldn’t send a code just now. Please check the email address and try again.";
}
