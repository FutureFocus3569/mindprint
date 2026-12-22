"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { browserSupabase } from "@/lib/supabase/browser";

type Step = "email" | "code";
type Method = "email" | "phone";

/** Mobile sign-in only shows once an SMS provider is connected in Supabase. */
export const PHONE_SIGNIN = process.env.NEXT_PUBLIC_PHONE_SIGNIN === "1";

/**
 * Turns what people type into the international format Supabase expects.
 * A local number starting with 0 is treated as a New Zealand number.
 */
export function normalisePhone(input: string) {
  const raw = input.replace(/[\s()-]/g, "");
  if (/^\+[1-9]\d{6,14}$/.test(raw)) return raw;
  if (/^00[1-9]\d{6,14}$/.test(raw)) return "+" + raw.slice(2);
  if (/^0[2-9]\d{6,10}$/.test(raw)) return "+64" + raw.slice(1);
  return null;
}

/**
 * Two-step, password-free sign-in: an email address or mobile number, then the
 * 6-digit code we send. Members stay anonymous either way: the address or number
 * is only used to sign in and is never shown to anyone.
 */
export function EmailCodeSignIn() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("email");
  const [method, setMethod] = useState<Method>("email");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [adult, setAdult] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function sendCode(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!adult) return setError("Mindprint is for adults 18 and over for now.");
    const options = { shouldCreateUser: true, data: { adult_confirmed: true } };
    if (method === "phone") {
      const number = normalisePhone(phone);
      if (!number) return setError("Please enter your mobile number, including the country code if you're outside New Zealand.");
      setBusy(true);
      const { error } = await browserSupabase().auth.signInWithOtp({ phone: number, options });
      setBusy(false);
      if (error) return setError(friendly(error.message, "phone"));
      setPhone(number);
      return setStep("code");
    }
    setBusy(true);
    const { error } = await browserSupabase().auth.signInWithOtp({ email: email.trim(), options });
    setBusy(false);
    if (error) return setError(friendly(error.message, "email"));
    setStep("code");
  }

  async function checkCode(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const { error } =
      method === "phone"
        ? await browserSupabase().auth.verifyOtp({ phone, token: code.trim(), type: "sms" })
        : await browserSupabase().auth.verifyOtp({ email: email.trim(), token: code.trim(), type: "email" });
    setBusy(false);
    if (error) return setError(`That code didn’t work. Check the newest ${method === "phone" ? "text" : "email"}, or send a new code.`);
    router.replace("/member");
    router.refresh();
  }

  const field = "min-h-13 w-full rounded-2xl border border-line-strong bg-surface px-4 text-[17px] text-ink";
  const primary = "flex min-h-13 w-full items-center justify-center rounded-full bg-ink text-[16px] font-medium text-page disabled:opacity-60";

  if (step === "code") {
    return (
      <form onSubmit={checkCode} className="flex w-full flex-col gap-3 text-left">
        <label htmlFor="code" className="text-sm text-ink-quiet">
          We {method === "phone" ? "texted" : "emailed"} a 6-digit code to <strong className="text-ink">{method === "phone" ? phone : email}</strong>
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
          Use a different {method === "phone" ? "number" : "email"} or send a new code
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={sendCode} className="flex w-full flex-col gap-3 text-left">
      {PHONE_SIGNIN && (
        <div role="group" aria-label="Sign in with" className="grid grid-cols-2 gap-1 rounded-full border border-line-strong p-1">
          {(["email", "phone"] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={method === m}
              onClick={() => { setMethod(m); setError(""); }}
              className={`min-h-11 rounded-full text-[15px] font-medium ${method === m ? "bg-ink text-page" : "text-ink"}`}
            >
              {m === "email" ? "Email" : "Mobile"}
            </button>
          ))}
        </div>
      )}
      {method === "email" ? (
        <>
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
        </>
      ) : (
        <>
          <label htmlFor="phone" className="text-sm text-ink-quiet">Your mobile number</label>
          <input
            id="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            required
            placeholder="021 123 4567 or +61 4…"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className={field}
            aria-describedby={error ? "signin-error phone-hint" : "phone-hint"}
          />
          <p id="phone-hint" className="text-xs text-ink-faint">Only used to text you a code. Nobody else ever sees it.</p>
        </>
      )}
      <label className="flex items-start gap-3 text-sm text-ink-quiet">
        <input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} className="mt-1 size-5" />
        I’m 18 or over
      </label>
      <button type="submit" disabled={busy} className={primary}>
        {busy ? "Sending…" : method === "phone" ? "Text me a 6-digit code" : "Email me a 6-digit code"}
      </button>
      {error && <p id="signin-error" role="alert" className="text-sm text-ink">{error}</p>}
    </form>
  );
}

function friendly(message: string, method: Method) {
  if (/rate|seconds/i.test(message)) return "Please wait a minute before asking for another code.";
  if (method === "phone") return "We couldn’t text a code just now. Please check the number and try again.";
  return "We couldn’t send a code just now. Please check the email address and try again.";
}
