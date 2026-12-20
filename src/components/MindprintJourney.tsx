"use client";

import Link from "next/link";
import { BrandPicker } from "@/components/BrandPicker";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CHARACTERISTICS } from "@/lib/characteristics";
import { DIMENSIONS, QUESTIONS, SCALE_LABELS } from "@/lib/mindprint/questions";
import { generateMindprint, type Answers } from "@/lib/mindprint/engine";
import { loadMindprint, saveMindprint, clearMindprint } from "@/lib/mindprint/storage";
import { MindprintArt } from "./MindprintArt";
import { MindprintResult } from "./MindprintResult";

type Step = { kind: "intro" } | { kind: "dimension"; index: number } | { kind: "traits" } | { kind: "words" } | { kind: "result" };

export function MindprintJourney() {
  const params = useSearchParams();
  const [step, setStep] = useState<Step>({ kind: "intro" });
  const [answers, setAnswers] = useState<Answers>({});
  const [traits, setTraits] = useState<string[]>([]);
  const [hiddenOnCard, setHiddenOnCard] = useState<string[]>([]);
  const [headline, setHeadline] = useState("");
  const [hasSaved, setHasSaved] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);

  // Restore anything already on this device, and pre-select a trait sent from a library page.
  useEffect(() => {
    const saved = loadMindprint();
    const add = params.get("add");
    // Restoring from localStorage has to happen after hydration, because the page is prerendered.
    /* eslint-disable react-hooks/set-state-in-effect */
    if (saved) {
      setAnswers(saved.answers);
      setTraits(saved.traits);
      setHiddenOnCard(saved.hiddenOnCard);
      setHeadline(saved.headline);
      setHasSaved(Boolean(saved.completedAt));
    }
    if (add && CHARACTERISTICS.some((c) => c.slug === add)) {
      setTraits((t) => (t.includes(add) ? t : [...t, add]));
      if (saved?.completedAt) setStep({ kind: "traits" });
    }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [params]);

  // Move focus to each new screen's heading so keyboard and screen-reader users keep their place.
  useEffect(() => {
    heading.current?.focus();
  }, [step]);

  const art = useMemo(() => generateMindprint(answers), [answers]);

  function persist(extra?: Partial<{ completedAt: string }>) {
    saveMindprint({ version: 1, answers, traits, hiddenOnCard, headline, ...extra });
  }

  function go(next: Step) {
    persist();
    setStep(next);
    window.scrollTo({ top: 0 });
  }

  function finish() {
    const completedAt = new Date().toISOString();
    persist({ completedAt });
    setHasSaved(true);
    setStep({ kind: "result" });
    window.scrollTo({ top: 0 });
  }

  const total = DIMENSIONS.length;

  if (step.kind === "result") {
    return (
      <MindprintResult
        art={art}
        traits={traits}
        hiddenOnCard={hiddenOnCard}
        headline={headline}
        onToggleCard={(slug) => {
          const next = hiddenOnCard.includes(slug) ? hiddenOnCard.filter((s) => s !== slug) : [...hiddenOnCard, slug];
          setHiddenOnCard(next);
          saveMindprint({ version: 1, answers, traits, hiddenOnCard: next, headline, completedAt: new Date().toISOString() });
        }}
        onEdit={() => go({ kind: "dimension", index: 0 })}
        onDelete={() => {
          clearMindprint();
          setAnswers({});
          setTraits([]);
          setHiddenOnCard([]);
          setHeadline("");
          setHasSaved(false);
          setStep({ kind: "intro" });
        }}
      />
    );
  }

  return (
    <main className="mx-auto flex max-w-[1240px] flex-wrap items-start gap-12 px-6 pb-24 pt-4 sm:px-8">
      <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-8">
        {step.kind === "intro" && (
          <>
            <div className="flex flex-col gap-5">
              <span className="text-sm font-medium uppercase tracking-[0.08em] text-lavender">Your Mindprint</span>
              <h1 ref={heading} tabIndex={-1} className="font-display text-5xl font-light leading-[1.05] outline-none sm:text-6xl">
                A portrait of how you experience the world.
              </h1>
              <p className="max-w-[560px] text-lg leading-relaxed text-ink-quiet">
                You’ll move through 12 parts of your mind, three gentle questions each. Every question is a spectrum
                between two ways of being, and both ends are good. Skip anything you like.
              </p>
              <ul className="flex flex-col gap-2 text-[15px] text-ink-quiet">
                <li>About 8 minutes</li>
                <li>No sign-up. Your answers stay on this device.</li>
                <li>No scores, no diagnosis, no labels you didn’t choose.</li>
              </ul>
            </div>
            <BrandPicker />
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={() => go({ kind: "dimension", index: 0 })} className="min-h-13 rounded-full bg-accent-fill px-7 text-[17px] font-medium text-accent-ink">
                {Object.keys(answers).length ? "Continue my Mindprint" : "Begin"}
              </button>
              {hasSaved && (
                <button type="button" onClick={() => setStep({ kind: "result" })} className="min-h-13 rounded-full border border-line-strong px-7 text-[17px] font-medium text-ink">
                  See my Mindprint
                </button>
              )}
            </div>
          </>
        )}

        {step.kind === "dimension" && (() => {
          const dim = DIMENSIONS[step.index];
          const qs = QUESTIONS.filter((q) => q.dimension === dim.id);
          const last = step.index === total - 1;
          return (
            <>
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-3 text-sm text-ink-faint">
                  <span>Part {step.index + 1} of {total}</span>
                  <span aria-hidden="true" className="h-1 flex-1 overflow-hidden rounded-full bg-line">
                    <span className="block h-full rounded-full bg-lavender" style={{ width: `${((step.index + 1) / total) * 100}%` }} />
                  </span>
                </div>
                <h1 ref={heading} tabIndex={-1} className="font-display text-4xl font-light outline-none sm:text-5xl">{dim.name}</h1>
              </div>
              {qs.map((q) => (
                <fieldset key={q.id} className="flex flex-col gap-4 rounded-[20px] border border-line bg-surface p-6">
                  <legend className="sr-only">{q.prompt}</legend>
                  <p aria-hidden="true" className="font-display text-[22px] leading-snug">{q.prompt}</p>
                  <div className="flex items-center justify-between gap-4 text-[15px] font-medium">
                    <span>{q.left}</span>
                    <span className="text-right">{q.right}</span>
                  </div>
                  <div className="grid grid-cols-5 gap-2">
                    {SCALE_LABELS.map((label, v) => {
                      const id = `${q.id}-${v}`;
                      const on = answers[q.id] === v;
                      return (
                        <label key={id} htmlFor={id} className="flex cursor-pointer justify-center py-2">
                          <input
                            id={id}
                            type="radio"
                            name={q.id}
                            checked={on}
                            onChange={() => setAnswers({ ...answers, [q.id]: v })}
                            className="peer sr-only"
                          />
                          <span className="sr-only">{`${label}: ${v < 2 ? q.left : v > 2 ? q.right : "in between"}`}</span>
                          <span
                            aria-hidden="true"
                            className={`block rounded-full border-2 transition-all peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-lavender ${on ? "border-lavender bg-lavender" : "border-line-strong bg-surface-solid"}`}
                            style={{ width: 22 + Math.abs(v - 2) * 6, height: 22 + Math.abs(v - 2) * 6 }}
                          />
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              ))}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button type="button" onClick={() => go(step.index === 0 ? { kind: "intro" } : { kind: "dimension", index: step.index - 1 })} className="min-h-12 rounded-full border border-line-strong px-6 text-ink">
                  Back
                </button>
                <button type="button" onClick={() => go(last ? { kind: "traits" } : { kind: "dimension", index: step.index + 1 })} className="min-h-12 rounded-full bg-accent-fill px-7 font-medium text-accent-ink">
                  {last ? "Nearly there" : "Next"}
                </button>
              </div>
            </>
          );
        })()}

        {step.kind === "traits" && (
          <>
            <div className="flex flex-col gap-3">
              <h1 ref={heading} tabIndex={-1} className="font-display text-4xl font-light outline-none sm:text-5xl">Does any of this sound like you?</h1>
              <p className="max-w-[600px] text-lg text-ink-quiet">
                Add anything that feels true for you. These are self-described: you don’t need a diagnosis, and Mindprint
                won’t suggest one.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {CHARACTERISTICS.map((c) => {
                const on = traits.includes(c.slug);
                return (
                  <button
                    key={c.slug}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setTraits(on ? traits.filter((t) => t !== c.slug) : [...traits, c.slug])}
                    className={`min-h-11 rounded-full px-4 text-[15px] text-ink ${on ? "border-2 border-lavender bg-lavender-soft font-medium" : "border border-line-strong"}`}
                  >
                    {c.name}
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button type="button" onClick={() => go({ kind: "dimension", index: total - 1 })} className="min-h-12 rounded-full border border-line-strong px-6 text-ink">Back</button>
              <button type="button" onClick={() => go({ kind: "words" })} className="min-h-12 rounded-full bg-accent-fill px-7 font-medium text-accent-ink">Next</button>
            </div>
          </>
        )}

        {step.kind === "words" && (
          <>
            <div className="flex flex-col gap-3">
              <h1 ref={heading} tabIndex={-1} className="font-display text-4xl font-light outline-none sm:text-5xl">Last step: in your own words</h1>
              <p className="max-w-[600px] text-lg text-ink-quiet">
                Finish the sentence however you like. It becomes the title of your Mindprint. You can leave it blank.
              </p>
            </div>
            <label htmlFor="headline" className="flex flex-col gap-2">
              <span className="font-display text-2xl">&ldquo;I have a mind that…&rdquo;</span>
              <input
                id="headline"
                value={headline}
                maxLength={80}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="thinks in patterns, not pictures"
                className="min-h-14 rounded-2xl border border-line-strong bg-surface-solid px-5 text-lg text-ink"
              />
            </label>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button type="button" onClick={() => go({ kind: "traits" })} className="min-h-12 rounded-full border border-line-strong px-6 text-ink">Back</button>
              <button type="button" onClick={finish} className="min-h-14 rounded-full bg-accent-fill px-9 text-lg font-semibold text-accent-ink">Reveal my Mindprint ✨</button>
            </div>
          </>
        )}
      </div>

      <aside aria-label="Your Mindprint so far" className="hidden min-w-0 flex-[1_1_360px] flex-col items-center gap-3 md:flex">
        <div className="halo flex aspect-square w-full max-w-[420px] items-center justify-center rounded-full">
          <MindprintArt art={art} label="Your Mindprint, taking shape as you answer" className="breathe size-[90%]" />
        </div>
        <p className="text-center text-sm text-ink-faint">Your Mindprint takes shape as you answer.</p>
      </aside>
      <p className="w-full text-sm text-ink-faint">
        Mindprint is for reflection, not diagnosis. <Link href="/privacy">How your answers are kept private</Link>
      </p>
    </main>
  );
}
