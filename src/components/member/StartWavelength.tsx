"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ACTIVITY_LABEL } from "@/lib/member/sample";
import { DRAFT_KEY, needsALook, similarWavelengths, wordIt } from "@/lib/member/match";

const TALK = ["Tips", "Wins", "Struggles", "Questions", "Just company"];

export function StartWavelength() {
  const router = useRouter();
  const [about, setAbout] = useState("");
  const [who, setWho] = useState("");
  const [talk, setTalk] = useState<string[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [different, setDifferent] = useState("");
  const [done, setDone] = useState<"live" | "look" | null>(null);

  const similar = useMemo(() => similarWavelengths(`${about} ${who} ${name}`), [about, who, name]);

  function askThere(slug: string) {
    try {
      sessionStorage.setItem(DRAFT_KEY, about);
    } catch {}
    router.push(`/member/wavelengths/${slug}?share=1`);
  }

  if (done)
    return (
      <div className="flex flex-col gap-3 rounded-3xl border border-lavender bg-lavender-soft p-6">
        <p className="text-xs font-medium uppercase tracking-[0.08em] text-iris">{done === "live" ? "Your Wavelength is live · preview" : "Almost there · preview"}</p>
        <h2 className="font-display text-3xl font-light">{name}</h2>
        <p className="text-ink-quiet">{description}</p>
        <p className="text-sm text-ink-faint">
          {done === "live"
            ? "You’re its host. People with matching traits and interests will see it suggested. Nothing was really created, because accounts aren’t switched on yet."
            : "This topic gets a quick look from the Mindprint team before it goes live, usually within a day, to keep everyone safe. Nothing was really sent, because accounts aren’t switched on yet."}
        </p>
        <Link href="/member/wavelengths" className="self-start">Back to Wavelengths</Link>
      </div>
    );

  const field = "rounded-2xl border border-line-strong bg-transparent p-3 text-ink";
  return (
    <form
      className="flex flex-col gap-7"
      onSubmit={(e) => {
        e.preventDefault();
        setDone(needsALook(`${name} ${description} ${about} ${who}`) ? "look" : "live");
      }}
    >
      <div className="flex flex-col gap-2">
        <label htmlFor="about" className="text-lg font-medium">1. What would people talk about?</label>
        <p className="text-sm text-ink-faint">Say it however it comes out. For example: “drawing when you can’t picture things”.</p>
        <textarea id="about" required rows={2} value={about} onChange={(e) => setAbout(e.target.value)} className={field} />
      </div>

      {similar.length > 0 && (
        <section aria-live="polite" aria-labelledby="similar" className="flex flex-col gap-3 rounded-3xl border border-line-strong bg-surface p-5">
          <h2 id="similar" className="font-medium">These might already be the place for it</h2>
          <p className="-mt-1 text-sm text-ink-faint">Asking in an established Wavelength usually gets you answers faster.</p>
          {similar.map((w) => (
            <div key={w.slug} className="flex flex-col gap-2 rounded-2xl border border-line p-4">
              <span className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-lg font-medium">{w.name}</span>
                <span className="rounded-full bg-lavender-soft px-2.5 py-0.5 text-xs text-iris">{ACTIVITY_LABEL[w.activity]}</span>
              </span>
              <span className="text-ink-quiet">{w.about}</span>
              <span className="flex flex-wrap gap-2 pt-1">
                <button type="button" onClick={() => askThere(w.slug)} className="min-h-11 rounded-full bg-accent-fill px-4 text-sm font-medium text-accent-ink">
                  Ask there instead
                </button>
                <Link href={`/member/wavelengths/${w.slug}`} className="inline-flex min-h-11 items-center rounded-full border border-line-strong px-4 text-sm text-ink no-underline">
                  Have a look
                </Link>
              </span>
            </div>
          ))}
        </section>
      )}

      <div className="flex flex-col gap-2">
        <label htmlFor="who" className="text-lg font-medium">2. Who is it for?</label>
        <p className="text-sm text-ink-faint">For example: “people with aphantasia who make art, any skill level”.</p>
        <input id="who" value={who} onChange={(e) => setWho(e.target.value)} className={`${field} min-h-12`} />
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-lg font-medium">3. What kind of talk? <span className="text-sm font-normal text-ink-faint">Pick any</span></legend>
        <div className="flex flex-wrap gap-2">
          {TALK.map((t) => {
            const on = talk.includes(t);
            return (
              <label key={t} className={`flex min-h-11 cursor-pointer items-center rounded-full border px-4 text-sm ${on ? "border-lavender bg-lavender-soft font-medium" : "border-line-strong"}`}>
                <input type="checkbox" checked={on} onChange={() => setTalk(on ? talk.filter((x) => x !== t) : [...talk, t])} className="sr-only" />
                {t}
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="flex flex-col gap-3 rounded-3xl border border-line p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-lg font-medium">4. Name and description</span>
          <button
            type="button"
            disabled={!about.trim()}
            onClick={() => {
              const w = wordIt(about, who);
              setName(w.name);
              setDescription(w.description);
            }}
            className="min-h-11 rounded-full border border-lavender px-4 text-sm text-ink disabled:opacity-50"
          >
            ✨ Help me word it
          </button>
        </div>
        <label htmlFor="name" className="text-sm text-ink-quiet">Name</label>
        <input id="name" required value={name} onChange={(e) => setName(e.target.value)} className={`${field} min-h-12`} />
        <label htmlFor="desc" className="text-sm text-ink-quiet">One-line description</label>
        <textarea id="desc" required rows={2} value={description} onChange={(e) => setDescription(e.target.value)} className={field} />
      </div>

      {similar.length > 0 && (
        <div className="flex flex-col gap-2">
          <label htmlFor="different" className="text-lg font-medium">How is yours different?</label>
          <p className="text-sm text-ink-faint">One sentence, so people know which to join. For example: “Just for faces and portraits”.</p>
          <input id="different" required value={different} onChange={(e) => setDifferent(e.target.value)} className={`${field} min-h-12`} />
        </div>
      )}

      <div className="flex flex-col gap-2">
        <button type="submit" className="min-h-13 self-start rounded-full bg-accent-fill px-7 text-[17px] font-medium text-accent-ink">Start my Wavelength</button>
        <p className="text-sm text-ink-faint">Most Wavelengths go live straight away. A few sensitive topics get a quick look from the Mindprint team first.</p>
      </div>
    </form>
  );
}
