"use client";

import { useState } from "react";

const PROMPTS = [
  "Tell them about something you noticed today.",
  "What are you deep into at the moment?",
  "What’s a small thing that made your week easier?",
];

export function LetterComposer({ to }: { to: string }) {
  const [draft, setDraft] = useState<string | null>(null);
  const [prompt, setPrompt] = useState(0);
  if (draft)
    return (
      <div className="rounded-3xl border border-lavender bg-lavender-soft p-5">
        <p className="text-xs font-medium uppercase tracking-[0.08em] text-iris">Your letter · preview</p>
        <p className="mt-2 whitespace-pre-line text-[17px] leading-relaxed">{draft}</p>
        <p className="mt-3 text-sm text-ink-faint">Not sent. Letters to {to} will send once accounts open.</p>
      </div>
    );
  return (
    <form
      className="flex flex-col gap-3 rounded-3xl border border-dashed border-line-strong p-5"
      onSubmit={(e) => {
        e.preventDefault();
        setDraft(String(new FormData(e.currentTarget).get("letter")));
      }}
    >
      <label htmlFor="letter" className="text-ink-quiet">Write back whenever you’re ready.</label>
      <textarea id="letter" name="letter" required rows={6} placeholder={PROMPTS[prompt]} className="rounded-2xl border border-line-strong bg-transparent p-4 text-[17px] leading-relaxed text-ink" />
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="min-h-11 rounded-full bg-accent-fill px-6 font-medium text-accent-ink">Send letter</button>
        <button type="button" onClick={() => setPrompt((prompt + 1) % PROMPTS.length)} className="min-h-11 rounded-full border border-line-strong px-5 text-sm text-ink">
          Give me another idea
        </button>
      </div>
    </form>
  );
}
