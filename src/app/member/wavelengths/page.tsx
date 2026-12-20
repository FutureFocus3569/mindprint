import type { Metadata } from "next";
import Link from "next/link";
import { ForYou } from "@/components/member/ForYou";
import { ACTIVITY_LABEL, WAVELENGTHS, type Wavelength } from "@/lib/member/sample";

export const metadata: Metadata = { title: "Wavelengths" };

function Row({ w }: { w: Wavelength }) {
  return (
    <Link href={`/member/wavelengths/${w.slug}`} className="flex flex-col gap-1 rounded-3xl border border-line bg-surface p-5 text-ink no-underline hover:border-line-strong">
      <span className="flex items-center justify-between gap-3">
        <span className="text-lg font-medium">{w.name}</span>
        {w.newCount > 0 && <span className="rounded-full bg-lavender-soft px-2.5 py-0.5 text-xs text-iris">{w.newCount} new</span>}
      </span>
      <span className="text-ink-quiet">{w.about}</span>
      <span className="text-sm text-ink-faint">{ACTIVITY_LABEL[w.activity]}</span>
    </Link>
  );
}

export default function WavelengthsPage() {
  const mine = WAVELENGTHS.filter((w) => w.joined);
  const more = WAVELENGTHS.filter((w) => !w.joined);
  return (
    <div className="flex max-w-[760px] flex-col gap-6 py-6 md:py-10">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-4xl font-light">Wavelengths</h1>
        <p className="text-ink-faint">Small, kind spaces to talk about one thing. No likes, no counts, no strangers messaging you.</p>
      </div>
      <section aria-labelledby="mine" className="flex flex-col gap-3">
        <h2 id="mine" className="text-xs font-medium uppercase tracking-[0.08em] text-lavender">Yours</h2>
        {mine.map((w) => <Row key={w.slug} w={w} />)}
      </section>
      <ForYou />
      <details className="group rounded-3xl border border-line">
        <summary className="flex min-h-13 cursor-pointer list-none items-center justify-between px-5 text-ink">
          Browse all Wavelengths <span aria-hidden="true" className="text-ink-faint group-open:rotate-90">›</span>
        </summary>
        <div className="flex flex-col gap-3 px-3 pb-3">
          {more.map((w) => <Row key={w.slug} w={w} />)}
        </div>
      </details>
      <Link href="/member/wavelengths/new" className="flex min-h-13 items-center justify-center rounded-full border border-dashed border-line-strong text-ink-quiet no-underline">
        + Start a Wavelength
      </Link>
    </div>
  );
}
