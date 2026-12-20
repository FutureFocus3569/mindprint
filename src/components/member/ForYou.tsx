"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { getCharacteristic } from "@/lib/characteristics";
import { similarWavelengths } from "@/lib/member/match";
import { ACTIVITY_LABEL, ME, type Wavelength } from "@/lib/member/sample";
import { loadMindprint } from "@/lib/mindprint/storage";

const noop = (cb: () => void) => {
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
};
const readTraits = () => JSON.stringify(loadMindprint()?.traits ?? null);

/** Wavelengths picked from the experiences someone confirmed in their Mindprint. */
export function useForYou(limit = 3) {
  const raw = useSyncExternalStore(noop, readTraits, () => "null");
  const saved: string[] | null = JSON.parse(raw);
  const own = Boolean(saved && saved.length);
  const traits = own ? saved! : ME.sharing;
  const options = traits.map((slug) => {
    const c = getCharacteristic(slug);
    if (!c) return { because: "", list: [] as Wavelength[] };
    const list = similarWavelengths(`${slug.replace(/-/g, " ")} ${c.name} ${c.summary}`, 3).filter((w) => !w.joined && !w.aboutALabel);
    return { because: c.name, list };
  });
  // Take each trait's best match in turn, so every suggestion is credited to the trait it fits best.
  const picks: { w: Wavelength; because: string }[] = [];
  for (const o of options) {
    const named = o.list.find((x) => x.name.toLowerCase() === o.because.toLowerCase());
    if (named && !picks.some((p) => p.w.slug === named.slug)) picks.push({ w: named, because: o.because });
  }
  for (let round = 0; round < 3; round++) {
    for (const o of options) {
      const w = o.list.find((x) => !picks.some((p) => p.w.slug === x.slug));
      if (w && o.list.indexOf(w) === round) picks.push({ w, because: o.because });
    }
  }
  return { own, picks: picks.slice(0, limit) };
}

export function ForYou() {
  const { own, picks } = useForYou();
  if (!picks.length) return null;
  return (
    <section aria-labelledby="for-you" className="flex flex-col gap-3">
      <h2 id="for-you" className="text-xs font-medium uppercase tracking-[0.08em] text-lavender">Picked for you</h2>
      <p className="-mt-1 text-sm text-ink-faint">
        {own ? "Based on what you said was true for you in your Mindprint." : "Based on Sky’s sample Mindprint. Make your own Mindprint and these change to suit you."}
      </p>
      {picks.map(({ w, because }) => (
        <Link key={w.slug} href={`/member/wavelengths/${w.slug}`} className="flex flex-col gap-1 rounded-3xl border border-lavender bg-surface p-5 text-ink no-underline">
          <span className="text-lg font-medium">{w.name}</span>
          <span className="text-ink-quiet">{w.about}</span>
          <span className="text-sm text-ink-faint">Because you said: {because} · {ACTIVITY_LABEL[w.activity]}</span>
        </Link>
      ))}
    </section>
  );
}

export function ForYouToday() {
  const { picks } = useForYou(1);
  const p = picks[0];
  if (!p) return null;
  return (
    <Link href={`/member/wavelengths/${p.w.slug}`} className="flex flex-col gap-2 rounded-3xl border border-line bg-surface p-5 text-ink no-underline md:p-6">
      <span className="text-xs font-medium uppercase tracking-[0.08em] text-lavender">A Wavelength for you</span>
      <span className="text-lg font-medium">{p.w.name}</span>
      <span className="text-ink-quiet">{p.w.about}</span>
      <span className="text-sm text-ink-faint">Because you said: {p.because}</span>
    </Link>
  );
}
