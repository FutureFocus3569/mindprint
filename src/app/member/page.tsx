import Link from "next/link";
import { MyPrint } from "@/components/member/MyPrint";
import { PersonPrint } from "@/components/member/PersonPrint";
import { ForYouToday } from "@/components/member/ForYou";
import { TodayQuestion } from "@/components/member/TodayQuestion";
import { ME, TWINS, WAVELENGTHS } from "@/lib/member/sample";
import { TodaySync } from "@/components/account/MemberBits";

export default function TodayPage() {
  const twin = TWINS.find((t) => t.unread);
  const fresh = WAVELENGTHS.filter((w) => w.joined && w.newCount > 0);
  return (
    <div className="flex flex-col gap-10 py-6 md:flex-row md:gap-14 md:py-10">
      <section aria-label="Your Mindprint" className="flex flex-col items-center gap-3 text-center md:w-[360px] md:shrink-0">
        <div className="halo breathe flex size-56 items-center justify-center rounded-full md:size-80">
          <MyPrint className="size-[82%]" />
        </div>
        <h1 className="font-display text-3xl font-light md:text-4xl">Hi, {ME.name}</h1>
        <p className="text-ink-quiet">“{ME.headline}”</p>
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          <Link href="/mindprint" className="inline-flex min-h-11 items-center rounded-full bg-accent-fill px-5 font-medium text-accent-ink no-underline">
            Make a card
          </Link>
          <Link href="/member/me" className="inline-flex min-h-11 items-center rounded-full border border-line-strong px-5 text-ink no-underline">
            My traits
          </Link>
        </div>
      </section>

      <section aria-labelledby="today-heading" className="flex min-w-0 flex-1 flex-col gap-4">
        <TodaySync />
        <h2 id="today-heading" className="text-ink-faint">Three things today. That’s all.</h2>

        {twin && (
          <Link href={`/member/twins/${twin.slug}`} className="wash flex items-center gap-4 rounded-3xl border border-line-strong p-5 text-ink no-underline md:p-6">
            <PersonPrint name={twin.name} size={64} />
            <span className="flex flex-col gap-1">
              <span className="text-xs font-medium uppercase tracking-[0.08em] text-iris">A letter arrived</span>
              <span className="font-display text-xl md:text-2xl">Your Mind Twin, {twin.name}, wrote back.</span>
              <span className="text-sm text-ink-faint">No rush to reply.</span>
            </span>
          </Link>
        )}

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-3xl border border-line bg-surface p-5 md:p-6">
            <TodayQuestion />
          </div>
          {fresh.length === 0 && <ForYouToday />}
          {fresh.map((w) => (
            <Link key={w.slug} href={`/member/wavelengths/${w.slug}`} className="flex flex-col gap-2 rounded-3xl border border-line bg-surface p-5 text-ink no-underline md:p-6">
              <span className="text-xs font-medium uppercase tracking-[0.08em] text-lavender">New in your Wavelengths</span>
              <span className="text-lg font-medium">{w.name}</span>
              <span className="text-ink-quiet">{w.newCount} new posts since Thursday. Read when you like.</span>
            </Link>
          ))}
        </div>
        <p className="pt-2 text-center text-sm text-ink-faint md:text-left">You’re all caught up. Nothing else is waiting.</p>
      </section>
    </div>
  );
}
