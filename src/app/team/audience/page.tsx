import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { teamMember } from "@/lib/deep-report/team";
import { ACTIVE_GOAL } from "@/lib/audience/config";
import { interestOptions, readable, type Overview, type RawReport } from "@/lib/audience/data";
import { countryName, regionName } from "@/lib/audience/places";
import { AudienceReport } from "@/components/audience/AudienceReport";
import { Bars, Columns, num, type Column } from "@/components/audience/Charts";
import { PublishForm } from "@/components/audience/Forms";

export const metadata: Metadata = { title: "Audience" };

export default function AudiencePage() {
  return (
    <Suspense fallback={<p className="py-10 text-ink-quiet">Loading…</p>}>
      <Audience />
    </Suspense>
  );
}

const iso = (d: Date) => d.toISOString().slice(0, 10);
/** The first day new numbers can replace the last ones, or null if they can now. */
function renewFrom(madeAt?: string) {
  if (!madeAt) return null;
  const next = new Date(new Date(madeAt).getTime() + 7 * 864e5);
  return next > new Date() ? iso(next) : null;
}
const show = (day: string, o: Intl.DateTimeFormatOptions) => new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", { timeZone: "UTC", ...o });

/** Every day or month in the window, with a zero where nobody visited. */
function fill(rows: { starts: string; active: number }[], unit: "day" | "month"): Column[] {
  const n = new Map(rows.map((r) => [r.starts, Number(r.active)]));
  const now = new Date();
  return Array.from({ length: unit === "day" ? 30 : 12 }, (_, i) => {
    const back = (unit === "day" ? 29 : 11) - i;
    const key =
      unit === "day"
        ? iso(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - back)))
        : iso(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - back, 1)));
    return unit === "day"
      ? { key, n: n.get(key) ?? 0, label: show(key, { day: "numeric", month: "short" }), short: show(key, { day: "numeric", month: "short" }) }
      : { key, n: n.get(key) ?? 0, label: show(key, { month: "long", year: "numeric" }), short: show(key, { month: "short", year: "numeric" }) };
  });
}

async function Audience() {
  const team = await teamMember();
  if (!team) return <p className="py-16 text-center text-ink-quiet">This page is for the team. <Link href="/signin">Sign in</Link></p>;
  const db = team.supabase;
  const [overview, preview, settings, interests, last] = await Promise.all([
    db.rpc("audience_overview"),
    db.rpc("preview_audience_report"),
    db.from("ad_settings").select("report_published").maybeSingle(),
    interestOptions(db),
    db.from("audience_reports").select("made_at").order("id", { ascending: false }).limit(1).maybeSingle(),
  ]);
  if (overview.error || preview.error) {
    console.error("Audience page", overview.error?.message ?? preview.error?.message);
    return <p className="py-16 text-center text-ink-quiet">The numbers couldn’t be loaded. Please try again in a minute.</p>;
  }
  const o = overview.data as Overview;
  const report = readable(preview.data as RawReport, interests)!;
  const published = Boolean((settings.data as { report_published: boolean } | null)?.report_published);
  const madeAt = (last.data as { made_at: string } | null)?.made_at;

  const wait = renewFrom(madeAt);

  const byCountry = new Map<string, { n: number; joined: number; regions: Overview["places"] }>();
  for (const p of o.places) {
    const c = byCountry.get(p.country) ?? { n: 0, joined: 0, regions: [] };
    c.n += p.active;
    c.joined += p.joined;
    c.regions.push(p);
    byCountry.set(p.country, c);
  }
  const countries = [...byCountry.entries()].sort((a, b) => b[1].n - a[1].n);
  const card = "flex flex-col gap-4 rounded-3xl border border-line bg-surface p-5";
  const stats = [
    [o.active_today, "active today"],
    [o.active_7, "active in 7 days"],
    [o.joined_30, "joined in 30 days"],
    [o.members, "members in total"],
  ] as const;
  const progress = (100 * o.active_30) / ACTIVE_GOAL;

  return (
    <div className="flex flex-col gap-8">
      <h1 className="font-display text-3xl font-light md:text-4xl">Audience</h1>

      <section aria-label="Progress" className={card}>
        <p className="flex flex-col">
          <span className="text-5xl font-bold tracking-tight">{num(o.active_30)}</span>
          <span className="text-ink-quiet">people active in the last 30 days, of our goal of {num(ACTIVE_GOAL)}</span>
        </p>
        <div role="progressbar" aria-label="Progress to the goal" aria-valuenow={o.active_30} aria-valuemin={0} aria-valuemax={ACTIVE_GOAL} className="h-3 overflow-hidden rounded bg-[var(--line)]">
          <div className="h-full bg-[#b98a12]" style={{ width: `${Math.min(progress, 100)}%`, minWidth: o.active_30 ? 3 : 0 }} />
        </div>
        <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {stats.map(([n, label]) => (
            <div key={label} className="flex flex-col-reverse">
              <dt className="text-sm text-ink-faint">{label}</dt>
              <dd className="text-2xl font-bold">{num(n)}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="grid items-start gap-4 md:grid-cols-2">
        <section className={card}>
          <h2 className="font-semibold">Active people each month</h2>
          <Columns data={fill(o.months, "month")} what="people" />
        </section>
        <section className={card}>
          <h2 className="font-semibold">Active people each day</h2>
          <Columns data={fill(o.days, "day")} what="people" />
        </section>
      </div>

      <section className={card}>
        <h2 className="text-xl font-medium">Countries and regions</h2>
        <p className="text-sm text-ink-quiet">People active in the last 30 days, where they last visited from. Estimated from the internet connection, so a VPN can put someone in the wrong place. Open a country to see its regions.</p>
        {countries.length === 0 && <p className="text-ink-quiet">Nobody counted yet. Visits are counted from when this goes live.</p>}
        <ul className="flex flex-col">
          {countries.map(([code, c]) => (
            <li key={code} className="border-b border-line last:border-b-0">
              <details>
                <summary className="flex min-h-12 cursor-pointer items-center justify-between gap-3">
                  <span className="font-medium">{countryName(code)}</span>
                  <span className="tabular-nums text-ink-quiet">{num(c.n)}{c.joined ? <span className="text-sm text-ink-faint"> · {num(c.joined)} new</span> : null}</span>
                </summary>
                <div className="pb-5 pt-2">
                  <Bars label={`Regions of ${countryName(code)}`} of={c.n} rows={c.regions.map((r) => ({ key: r.region || "none", label: regionName(code, r.region), n: r.active }))} />
                </div>
              </details>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="advertisers-heading" className="flex flex-col gap-4">
        <h2 id="advertisers-heading" className="text-xl font-medium">What advertisers can see</h2>
        <div className={card}>
          <p className="font-medium">{published && madeAt ? `Published. Advertisers see the numbers from ${show(madeAt.slice(0, 10), { day: "numeric", month: "long" })}.` : "Not published. Advertisers see no numbers."}</p>
          <p className="text-sm text-ink-quiet">
            Below are today’s numbers as advertisers would see them on the <Link href="/advertise">advertise page</Link>. The numbers can be renewed once a week, so nobody can watch them change as one person joins. {num(o.answered)} {o.answered === 1 ? "member has" : "members have"} answered the optional questions.
          </p>
          {wait && madeAt && <p className="text-sm text-ink-quiet">{published ? "" : `Publishing now shows the numbers saved on ${show(madeAt.slice(0, 10), { day: "numeric", month: "long" })}. `}New numbers can be published from {show(wait, { day: "numeric", month: "long" })}.</p>}
          <PublishForm published={published} renewable={!wait} />
        </div>
        <AudienceReport report={report} />
      </section>
    </div>
  );
}
