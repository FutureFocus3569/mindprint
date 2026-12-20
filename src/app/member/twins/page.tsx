import type { Metadata } from "next";
import Link from "next/link";
import { PersonPrint } from "@/components/member/PersonPrint";
import { TWINS } from "@/lib/member/sample";

export const metadata: Metadata = { title: "Mind Twins" };

export default function TwinsPage() {
  return (
    <div className="flex max-w-[760px] flex-col gap-6 py-6 md:py-10">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-4xl font-light">Mind Twins</h1>
        <p className="text-ink-faint">People whose minds work a lot like yours. You both said yes before anyone could write.</p>
      </div>
      {TWINS.map((t) => (
        <Link key={t.slug} href={`/member/twins/${t.slug}`} className="flex items-center gap-4 rounded-3xl border border-line bg-surface p-5 text-ink no-underline">
          <PersonPrint name={t.name} size={56} />
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="flex items-center justify-between gap-2">
              <span className="text-lg font-medium">{t.name}</span>
              {t.unread && <span className="rounded-full bg-lavender-soft px-2.5 py-0.5 text-xs text-iris">New letter</span>}
            </span>
            <span className="text-sm text-ink-faint">{t.pace}</span>
            <span className="text-sm text-ink-quiet">You share: {t.shared.join(", ")}</span>
          </span>
        </Link>
      ))}
      <section aria-labelledby="new-twin" className="wash flex flex-col gap-3 rounded-3xl border border-line p-6">
        <h2 id="new-twin" className="font-display text-2xl">Meet a new Mind Twin</h2>
        <p className="text-ink-quiet">Each week we suggest someone who shares your quirks. You see what you have in common first, and nothing happens unless you both say yes.</p>
        <span className="self-start rounded-full border border-line-strong px-4 py-2 text-sm text-ink-faint">Next suggestion on Monday</span>
      </section>
    </div>
  );
}
