import type { Metadata } from "next";
import { WaitlistForm } from "@/components/WaitlistForm";

export const metadata: Metadata = { title: "The Mindprint report" };

const INCLUDES = [
  "A longer, richer reflection journey",
  "A personal guide to how your mind works, written as strengths, in your own words",
  "Practical ideas for work, study, relationships and rest that fit how you think",
  "A high-resolution Mindprint to download and keep",
];

export default function ReportPage() {
  return (
    <main className="mx-auto flex max-w-[860px] flex-col gap-8 px-6 pb-24 pt-4 sm:px-8">
      <h1 className="font-display text-5xl font-light sm:text-6xl">The Mindprint report</h1>
      <p className="text-lg leading-relaxed text-ink-quiet">
        A deeper look at the way your mind works, written to help you see your strengths. Still no scores, and never a
        diagnosis.
      </p>
      <ul className="flex flex-col gap-3 rounded-3xl border border-line bg-surface p-8 text-[17px]">
        {INCLUDES.map((i) => (
          <li key={i} className="flex gap-3">
            <span aria-hidden="true" className="mt-2.5 size-2 flex-none rounded-full bg-lavender" />
            {i}
          </li>
        ))}
      </ul>
      <div className="wash flex flex-col gap-2 rounded-3xl p-8">
        <p className="font-display text-3xl">NZ$29, one-off</p>
        <p className="mb-3 text-ink-quiet">The report is being written. Join the waitlist and we&apos;ll tell you first.</p>
        <WaitlistForm list="report" button="Join the waitlist" />
      </div>
    </main>
  );
}
