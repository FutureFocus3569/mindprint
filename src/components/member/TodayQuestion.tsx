"use client";

import { useState } from "react";
import { TODAY_QUESTION } from "@/lib/member/sample";

export function TodayQuestion() {
  const [pick, setPick] = useState<string | null>(null);
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-2 text-xs font-medium uppercase tracking-[0.08em] text-lavender">Today’s question</legend>
      <p className="font-display text-2xl leading-snug">{TODAY_QUESTION.prompt}</p>
      <div className="flex flex-wrap gap-2">
        {TODAY_QUESTION.options.map((o) => (
          <label
            key={o}
            className={`flex min-h-11 cursor-pointer items-center rounded-full border px-4 text-sm font-medium ${pick === o ? "border-lavender bg-lavender-soft" : "border-line-strong"}`}
          >
            <input type="radio" name="today" value={o} checked={pick === o} onChange={() => setPick(o)} className="sr-only" />
            {o}
          </label>
        ))}
      </div>
      <p aria-live="polite" className="min-h-5 text-sm text-ink-faint">
        {pick && "Thanks. Tomorrow you’ll see how other members answered."}
      </p>
    </fieldset>
  );
}
