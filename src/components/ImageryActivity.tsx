"use client";

import Link from "next/link";
import { useState } from "react";

const OPTIONS = [
  { label: "Nothing at all", msg: "Seeing nothing is common for people with aphantasia. Many think in facts, words or feelings instead." },
  { label: "Dim and vague", msg: "A dim, vague image sits between none and vivid. Imagery is a spectrum." },
  { label: "Somewhat clear", msg: "Somewhere in the middle. Many people describe their imagery this way." },
  { label: "Clear", msg: "A clear image. Every point on the spectrum is a normal way to be." },
  { label: "As vivid as real", msg: "Imagery as vivid as reality is sometimes called hyperphantasia." },
];

export function ImageryActivity({ slug }: { slug: string }) {
  const [pick, setPick] = useState<number | null>(null);
  return (
    <section aria-labelledby="try" className="wash flex flex-col gap-4 rounded-3xl p-8">
      <h2 id="try" className="font-display text-3xl">Try it: close your eyes and picture a red apple.</h2>
      <p className="text-ink-quiet">What did you experience? There is no right answer.</p>
      <div role="radiogroup" aria-label="How vivid was the apple?" className="flex flex-wrap gap-2.5">
        {OPTIONS.map((o, i) => (
          <button
            key={o.label}
            type="button"
            role="radio"
            aria-checked={pick === i}
            onClick={() => setPick(i)}
            className={`min-h-12 rounded-full px-4 text-[15px] text-ink ${pick === i ? "border-2 border-lavender bg-surface-solid" : "border border-line-strong bg-surface"}`}
          >
            {o.label}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        {pick !== null && (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-surface-solid p-5">
            <span className="max-w-[520px] text-[15px] leading-relaxed">{OPTIONS[pick].msg}</span>
            <Link href={`/mindprint?add=${slug}`} className="inline-flex min-h-12 items-center rounded-full bg-accent-fill px-5 font-medium text-accent-ink no-underline">
              Add to my Mindprint
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
