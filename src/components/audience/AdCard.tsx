"use client";

import { useActionState, useEffect, useRef } from "react";
import Link from "next/link";
import { reportAd } from "@/app/actions/audience";
import type { PickedAd } from "@/lib/audience/data";

const seen = new Set<string>();

/** Always marked as an ad, always says who paid, and looks different from a member's post. */
export function AdCard({ ad }: { ad: PickedAd }) {
  const box = useRef<HTMLElement>(null);
  const [state, action, pending] = useActionState(reportAd, {});

  // Count a view only once at least half the ad has been on screen for a second.
  useEffect(() => {
    if (!box.current || seen.has(ad.id)) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const watch = new IntersectionObserver(
      ([e]) => {
        clearTimeout(timer);
        if (!e.isIntersecting) return;
        timer = setTimeout(() => {
          watch.disconnect();
          if (seen.has(ad.id)) return;
          seen.add(ad.id);
          void fetch(`/api/ad/${ad.id}`, { method: "POST", keepalive: true }).catch(() => {});
        }, 1000);
      },
      { threshold: 0.5 },
    );
    watch.observe(box.current);
    return () => {
      clearTimeout(timer);
      watch.disconnect();
    };
  }, [ad.id]);

  const why = [
    ad.by_country ? "It’s being shown to everyone in your country" : "It’s being shown to everyone",
    ad.by_space ? " who opens this space." : ".",
  ].join("");

  return (
    <aside ref={box} aria-label={`Ad from ${ad.advertiser}`} className="flex flex-col gap-2 rounded-3xl border border-dashed border-line-strong bg-page p-5 md:p-6">
      <p className="flex flex-wrap items-center gap-2 text-sm text-ink-quiet">
        <span className="rounded bg-ink px-2 py-0.5 text-xs font-bold text-white">Ad</span>
        <span>
          {ad.advertiser}
          {ad.paid_by && ad.paid_by !== ad.advertiser ? `, paid for by ${ad.paid_by}` : ""}
        </span>
      </p>
      <p className="text-lg font-medium leading-snug">
        <a href={`/api/ad/${ad.id}`} target="_blank" rel="sponsored noopener noreferrer" className="inline-flex min-h-11 items-center text-ink">
          {ad.headline}
          <span className="sr-only"> (opens the advertiser’s website)</span>
        </a>
      </p>
      {ad.body && <p className="text-ink-quiet">{ad.body}</p>}
      <details className="text-sm text-ink-quiet">
        <summary className="min-h-11 cursor-pointer content-center">Why this ad?</summary>
        <div className="flex flex-col items-start gap-2 pb-1">
          <p>{why} We don’t use your posts, the spaces you’ve joined or anything you’ve told us about yourself to choose ads, and the advertiser can’t see who you are.</p>
          <p>Ads help keep this free. <Link href="/privacy">How your privacy works</Link></p>
          {state.ok ? (
            <p role="status">{state.ok}</p>
          ) : (
            <form action={action}>
              <input type="hidden" name="ad" value={ad.id} />
              <button type="submit" disabled={pending} className="min-h-11 underline">Report this ad</button>
              {state.error && <p role="alert">{state.error}</p>}
            </form>
          )}
        </div>
      </details>
    </aside>
  );
}
