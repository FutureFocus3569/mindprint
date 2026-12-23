import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { AD_POLICY } from "@/lib/audience/config";
import { publishedReport } from "@/lib/audience/data";
import { AudienceReport } from "@/components/audience/AudienceReport";
import { EnquiryForm } from "@/components/audience/Forms";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Advertise",
  description: `Reach the ${SITE.name} community with clearly labelled, respectful ads.`,
};

/** For businesses: who's here (in totals), how ads work, what isn't allowed, and how to get in touch. */
export default function AdvertisePage() {
  const h2 = "text-2xl font-bold tracking-tight sm:text-3xl";
  return (
    <main className="mx-auto flex max-w-[1000px] flex-col gap-14 px-5 pb-20 pt-6 sm:px-8 sm:pt-12">
      <section className="flex max-w-[720px] flex-col gap-4">
        <h1 className="text-4xl font-bold leading-tight tracking-tight sm:text-5xl">Advertise with {SITE.name}</h1>
        <p className="text-lg leading-relaxed text-ink-quiet">
          Put your business in front of people who come here to talk to each other. One clearly marked ad at a time, chosen by country and topic, with no tracking.
        </p>
        <a href="#contact" className="inline-flex min-h-12 items-center self-start rounded-md bg-accent-fill px-6 font-semibold text-accent-ink no-underline">Get in touch</a>
      </section>

      <section aria-labelledby="who-heading" className="flex flex-col gap-5">
        <h2 id="who-heading" className={h2}>Who’s here</h2>
        <Suspense fallback={<p className="text-ink-quiet">Loading…</p>}>
          <Numbers />
        </Suspense>
      </section>

      <section aria-labelledby="how-heading" className="flex flex-col gap-5">
        <h2 id="how-heading" className={h2}>How ads work</h2>
        <ul className="grid gap-6 sm:grid-cols-3">
          {[
            ["Choose where", "Pick the countries you want, and topics that suit what you do. We keep ads out of sensitive topics."],
            ["Always labelled", "Every ad says “Ad” and who paid for it. Our team reads each one before it runs."],
            ["Simple results", "You get total views and clicks by country. You won’t get names, profiles or anything about a person."],
          ].map(([t, d]) => (
            <li key={t} className="flex flex-col gap-1.5 border-t-2 border-ink pt-3">
              <span className="font-bold">{t}</span>
              <span className="text-ink-quiet">{d}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="grid gap-6 rounded-lg border border-line bg-white p-5 sm:grid-cols-2 sm:p-7">
        {([["Good fits", AD_POLICY.welcome], ["What we don’t accept", AD_POLICY.never]] as const).map(([t, items]) => (
          <div key={t} className="flex flex-col gap-3">
            <h2 className="text-xl font-bold">{t}</h2>
            <ul className="flex list-disc flex-col gap-2 pl-5 text-ink-quiet">{items.map((i) => <li key={i}>{i}</li>)}</ul>
          </div>
        ))}
      </section>

      <section id="contact" aria-labelledby="contact-heading" className="flex max-w-[720px] scroll-mt-6 flex-col gap-5">
        <h2 id="contact-heading" className={h2}>Get in touch</h2>
        <EnquiryForm />
        <p className="text-sm text-ink-faint">Members’ privacy comes first. <Link href="/privacy">Read how it works</Link></p>
      </section>
    </main>
  );
}

async function Numbers() {
  const report = await publishedReport();
  if (!report) return <p className="rounded-lg border border-line bg-white p-5 text-ink-quiet">We’re growing. We’ll publish audience numbers here once there are enough members to do it without identifying anyone.</p>;
  return <AudienceReport report={report} />;
}
