"use client";

import { useState } from "react";
import type { ReplyWish } from "@/lib/member/sample";

/** Reply options follow what the poster asked for. */
export function PostActions({ who, wish }: { who: string; wish: ReplyWish }) {
  const [sat, setSat] = useState(false);
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);

  if (wish === "just-listen") {
    return (
      <button
        type="button"
        aria-pressed={sat}
        onClick={() => setSat(!sat)}
        className={`self-start min-h-11 rounded-full border px-4 text-sm ${sat ? "border-lavender bg-lavender-soft" : "border-line-strong"} text-ink`}
      >
        {sat ? `You’re sitting with ${who}` : "Sit with them"}
      </button>
    );
  }
  if (sent) return <p className="text-sm text-ink-faint">Preview only: replies are checked for kindness, then sent, once accounts open.</p>;
  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="self-start min-h-11 rounded-full border border-line-strong px-4 text-sm text-ink">
        {wish === "ideas" ? "Share an idea" : wish === "reassurance" ? "Reassure them" : "Reply"}
      </button>
    );
  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        setSent(true);
      }}
    >
      <label className="text-sm text-ink-quiet" htmlFor={`reply-${who}`}>
        Your reply to {who}
      </label>
      <textarea id={`reply-${who}`} required rows={3} className="rounded-2xl border border-line-strong bg-transparent p-3 text-ink" />
      <div className="flex gap-2">
        <button type="submit" className="min-h-11 rounded-full bg-accent-fill px-5 text-sm font-medium text-accent-ink">Send reply</button>
        <button type="button" onClick={() => setOpen(false)} className="min-h-11 rounded-full border border-line-strong px-5 text-sm text-ink">Cancel</button>
      </div>
    </form>
  );
}
