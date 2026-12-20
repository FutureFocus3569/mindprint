import type { Metadata } from "next";
import { WaitlistForm } from "@/components/WaitlistForm";

export const metadata: Metadata = { title: "The founding circle" };

const CARE = [
  "You choose how people respond: advice, reassurance, practical ideas, or just listen.",
  "\"Just listen\" means gentle reactions only, never written replies.",
  "Every reply is checked before you see it. Anything unkind is held back.",
  "No follower counts, likes, downvotes or messages from strangers.",
  "Talk about trauma by all means, without graphic detail.",
  "Mute, block or report anything, any time.",
];

export default function CirclePage() {
  return (
    <main className="mx-auto flex max-w-[1240px] flex-wrap items-start gap-10 px-6 pb-24 pt-4 sm:px-8">
      <section className="flex min-w-0 flex-[999_1_600px] flex-col gap-8">
        <div className="flex flex-col gap-4">
          <h1 className="font-display text-5xl font-light sm:text-6xl">The founding circle</h1>
          <p className="max-w-[640px] text-lg leading-relaxed text-ink-quiet">
            A small, invite-only space for Mindprint&apos;s first members, hosted by the people who made it. Come as you
            are. Post when you want, read when you want, and be met with kindness.
          </p>
        </div>
        <div className="wash flex flex-col gap-4 rounded-3xl p-8">
          <h2 className="font-display text-3xl">How we care for each other</h2>
          <ul className="flex flex-col gap-3 text-[17px] leading-relaxed">
            {CARE.map((c) => (
              <li key={c} className="flex gap-3">
                <span aria-hidden="true" className="mt-2.5 size-2 flex-none rounded-full bg-lavender" />
                {c}
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col gap-2 rounded-3xl border border-line bg-surface p-8">
          <h2 className="text-xl font-semibold">Ask to join</h2>
          <p className="mb-3 text-ink-quiet">
            We&apos;re setting the circle up carefully. Leave your email and you&apos;ll be among the first invited.
          </p>
          <WaitlistForm list="circle" button="Ask for an invitation" />
        </div>
      </section>
      <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-3 rounded-3xl bg-feature p-7 text-feature-ink">
        <h2 className="text-lg font-semibold">Need to talk to someone now?</h2>
        <p className="leading-relaxed text-[#c3c5d0]">
          Find a free, confidential helpline in your country at{" "}
          <a href="https://findahelpline.com" target="_blank" rel="noopener noreferrer" className="text-white underline">
            findahelpline.com
          </a>
          . If you’re in danger right now, call your local emergency number.
        </p>
      </aside>
    </main>
  );
}
