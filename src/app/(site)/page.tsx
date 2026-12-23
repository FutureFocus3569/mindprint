import Link from "next/link";
import { ParentLanding } from "@/components/parent/ParentSite";
import { SITE } from "@/lib/site";
import Image from "next/image";
import { EvidenceTag } from "@/components/EvidenceTag";
import { CHARACTERISTICS, HOMEPAGE_QUESTIONS } from "@/lib/characteristics";
import { EVIDENCE, EVIDENCE_ORDER } from "@/lib/evidence";

const LABEL_EXAMPLES: Record<string, string> = {
  clinical: "Autism, ADHD.",
  research: "Aphantasia, synesthesia.",
  emerging: "Anendophasia.",
  community: "Monotropism.",
  everyday: "Visual thinking.",
};

const STEPS = [
  { n: "01", title: "Reflect", body: "Thoughtful questions about imagination, senses, attention, memory and connection. Skip anything. Add your own words." },
  { n: "02", title: "See yourself", body: "Your answers become an artwork that is yours alone. No scores, no percentages, no labels you did not choose." },
  { n: "03", title: "Share, or don't", body: "Keep it private, or make a card showing only what you pick. Take it back any time." },
];

export default function Home() {
  if (!SITE.mindprint) return <ParentLanding />;
  return (
    <main>
      <section className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-12 px-6 pb-24 pt-10 sm:px-8 sm:pt-14">
        <div className="flex min-w-0 flex-[1_1_480px] flex-col gap-7">
          <span className="text-sm font-medium uppercase tracking-[0.08em] text-lavender">A home for how minds differ</span>
          <h1 className="font-display text-5xl font-light leading-[1.02] tracking-tight sm:text-7xl">
            Discover the uniqueness of your mind.
          </h1>
          <p className="max-w-[540px] text-xl leading-relaxed text-ink-quiet">
            Explore how people think, sense and imagine differently. Then make a Mindprint, an artwork drawn from how you
            experience the world. No diagnosis needed, and nothing to prove.
          </p>
          <div className="flex flex-wrap gap-3.5">
            <Link href="/mindprint" className="inline-flex min-h-13 items-center rounded-full bg-accent-fill px-7 text-[17px] font-medium text-accent-ink no-underline">
              Make my Mindprint
            </Link>
            <Link href="/library" className="inline-flex min-h-13 items-center rounded-full border border-line-strong px-7 text-[17px] font-medium text-ink no-underline">
              Explore the library
            </Link>
          </div>
          <p className="text-sm text-ink-faint">About 8 minutes · No sign-up · Your answers stay on your device</p>
        </div>
        <div className="flex min-w-0 flex-[1_1_380px] justify-center">
          <div className="halo flex aspect-square w-full max-w-[520px] items-center justify-center rounded-full">
            <Image
              src="/mindprint-sample.svg"
              alt="An example Mindprint: fine iridescent lines in lavender, blue and silver curving like a fingerprint"
              width={600}
              height={600}
              priority
              className="breathe size-[88%]"
            />
          </div>
        </div>
      </section>

      <section aria-labelledby="q-head" className="mx-auto flex max-w-[1240px] flex-col gap-10 px-6 pb-28 sm:px-8">
        <div className="flex max-w-[720px] flex-col gap-3">
          <h2 id="q-head" className="font-display text-4xl leading-tight sm:text-[44px]">Minds differ in ways most people never notice.</h2>
          <p className="text-lg text-ink-quiet">Start with a question. Every answer is normal for somebody.</p>
        </div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(300px,1fr))] gap-5">
          {HOMEPAGE_QUESTIONS.map((q) => {
            const c = CHARACTERISTICS.find((x) => x.slug === q.slug)!;
            return (
              <Link
                key={q.slug}
                href={`/library/${c.slug}`}
                className="flex flex-col gap-3.5 rounded-[20px] border border-line bg-surface p-7 text-ink no-underline transition-colors hover:border-lavender"
              >
                <span className="font-display text-2xl leading-snug">{c.question}</span>
                <span className="flex flex-wrap items-center justify-between gap-3">
                  <span className="font-semibold">{q.topic}</span>
                  <EvidenceTag status={c.evidence} />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <section id="library" aria-labelledby="lib-head" className="border-y border-line bg-surface-solid">
        <div className="mx-auto flex max-w-[1240px] flex-wrap gap-14 px-6 py-24 sm:px-8">
          <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-5">
            <h2 id="lib-head" className="font-display text-4xl sm:text-[44px]">The library of minds</h2>
            <p className="text-lg leading-relaxed text-ink-quiet">
              Plain explanations, lived experiences, research and talks for each characteristic. Every page links to its
              evidence and says clearly what kind of thing it describes.
            </p>
            <form action="/library" className="mt-2 flex flex-col gap-2">
              <label htmlFor="q" className="text-sm font-medium text-ink-quiet">Search the library</label>
              <div className="flex min-h-14 items-center gap-2.5 rounded-full border border-line-strong bg-page px-5">
                <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="text-ink-faint"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
                <input id="q" name="q" type="search" placeholder="Try aphantasia, sensory, inner voice" className="min-w-0 flex-1 bg-transparent text-[17px] text-ink outline-none" />
              </div>
            </form>
          </div>
          <div className="flex min-w-0 flex-[1_1_520px] flex-col">
            <h3 className="mb-2 text-[15px] font-semibold text-ink-quiet">What the labels mean</h3>
            {EVIDENCE_ORDER.map((k, i) => (
              <div key={k} className={`flex flex-wrap items-baseline gap-3.5 py-3.5 ${i < 4 ? "border-b border-line" : ""}`}>
                <span className="w-[230px] flex-none"><EvidenceTag status={k} /></span>
                <span className="text-[15px] leading-normal text-ink-quiet">{EVIDENCE[k].meaning} {LABEL_EXAMPLES[k]}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="how" aria-labelledby="how-head" className="mx-auto flex max-w-[1240px] flex-col gap-12 px-6 py-28 sm:px-8">
        <h2 id="how-head" className="max-w-[760px] font-display text-4xl leading-tight sm:text-[44px]">A Mindprint is a portrait, not a test result.</h2>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-10">
          {STEPS.map((s) => (
            <div key={s.n} className="flex flex-col gap-3 border-t border-line-strong pt-6">
              <span className="font-display text-xl text-lavender">{s.n}</span>
              <h3 className="text-[22px] font-semibold">{s.title}</h3>
              <p className="text-[17px] leading-relaxed text-ink-quiet">{s.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto flex max-w-[1240px] flex-wrap gap-6 px-6 pb-28 sm:px-8">
        <div className="flex min-w-0 flex-[1_1_560px] flex-col gap-4 rounded-3xl bg-feature p-10 text-feature-ink">
          <span className="text-[13px] font-medium uppercase tracking-[0.08em] text-[#b3a6ff]">From the research</span>
          <h2 className="font-display text-3xl">Not everybody has an inner voice</h2>
          <p className="text-[17px] leading-relaxed text-[#c3c5d0]">
            Researchers named the experience of thinking without inner speech in 2024 and began testing how it affects
            memory and problem solving.
          </p>
          <p className="text-sm text-[#a2a5b4]">
            Nedergaard and Lupyan, Psychological Science, 2024 ·{" "}
            <a href="https://doi.org/10.1177/09567976241243004" className="text-[#b3a6ff]">Read the paper</a>
          </p>
        </div>
        <div className="flex min-w-0 flex-[1_1_360px] flex-col gap-4 rounded-3xl border border-line bg-surface p-10">
          <h2 className="font-display text-[28px]">What Mindprint is not</h2>
          <p className="leading-relaxed text-ink-quiet">
            Not a diagnosis or a screening tool. Not therapy. Not a dating app. Your answers are private by default and
            never sold.
          </p>
          <Link href="/privacy" className="text-[15px] font-medium">How we handle your information</Link>
        </div>
      </section>

      <section aria-labelledby="com-head" className="mx-auto max-w-[1240px] px-6 pb-28 sm:px-8">
        <div className="wash flex flex-wrap items-center justify-between gap-8 rounded-[28px] p-12">
          <div className="flex min-w-0 flex-[1_1_520px] flex-col gap-3">
            <h2 id="com-head" className="font-display text-4xl">A circle, not a comments section.</h2>
            <p className="text-[17px] leading-relaxed text-ink-quiet">
              Our founding circle is small and invite-only. You choose how people respond to you. No follower counts, no
              downvotes, no messages from strangers.
            </p>
          </div>
          <Link href="/circle" className="inline-flex min-h-13 items-center rounded-full bg-accent-fill px-7 font-medium text-accent-ink no-underline">
            Ask to join
          </Link>
        </div>
      </section>
    </main>
  );
}
