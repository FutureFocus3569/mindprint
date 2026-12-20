"use client";

import { useState, useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";
import { DRAFT_KEY } from "@/lib/member/match";
import { REPLY_WISHES, type ReplyWish } from "@/lib/member/sample";

const noop = () => () => {};

export function PostComposer({ wavelength }: { wavelength: string }) {
  // Arriving from "Ask there instead" opens the composer with the words they already wrote.
  const fromStart = useSearchParams().get("share") === "1";
  const draft = useSyncExternalStore(
    noop,
    () => {
      try {
        return sessionStorage.getItem(DRAFT_KEY) ?? "";
      } catch {
        return "";
      }
    },
    () => "",
  );
  const [closed, setClosed] = useState(false);
  const [opened, setOpenState] = useState(false);
  const open = opened || (fromStart && !closed);
  const setOpen = (v: boolean) => {
    setOpenState(v);
    if (!v) setClosed(true);
  };
  const [wish, setWish] = useState<ReplyWish>("anything");
  const [posted, setPosted] = useState<string | null>(null);

  if (posted)
    return (
      <div className="rounded-3xl border border-lavender bg-lavender-soft p-5">
        <p className="font-medium">Preview of your post</p>
        <p className="mt-2 leading-relaxed">{posted}</p>
        <p className="mt-2 text-sm text-ink-faint">Only you can see this. Once accounts open, posts go to {wavelength} after a quick kindness check.</p>
      </div>
    );
  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="min-h-13 w-full rounded-full bg-accent-fill px-6 text-[17px] font-medium text-accent-ink">
        Share something
      </button>
    );
  return (
    <form
      className="flex flex-col gap-4 rounded-3xl border border-line-strong bg-surface p-5"
      onSubmit={(e) => {
        e.preventDefault();
        const text = new FormData(e.currentTarget).get("text");
        setPosted(String(text));
      }}
    >
      <label htmlFor="post-text" className="font-medium">What’s on your mind?</label>
      <textarea id="post-text" name="text" required rows={4} defaultValue={fromStart ? draft : undefined} autoFocus={fromStart} className="rounded-2xl border border-line-strong bg-transparent p-3 text-ink" />
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">How would you like people to reply?</legend>
        <div className="flex flex-wrap gap-2">
          {REPLY_WISHES.map((w) => (
            <label key={w.value} className={`flex min-h-11 cursor-pointer items-center rounded-full border px-4 text-sm ${wish === w.value ? "border-lavender bg-lavender-soft font-medium" : "border-line-strong"}`}>
              <input type="radio" name="wish" value={w.value} checked={wish === w.value} onChange={() => setWish(w.value)} className="sr-only" />
              {w.label}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="flex gap-2">
        <button type="submit" className="min-h-11 rounded-full bg-accent-fill px-6 font-medium text-accent-ink">Share</button>
        <button type="button" onClick={() => setOpen(false)} className="min-h-11 rounded-full border border-line-strong px-6 text-ink">Not now</button>
      </div>
    </form>
  );
}
