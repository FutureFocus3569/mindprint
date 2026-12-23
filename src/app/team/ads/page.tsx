import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { teamMember } from "@/lib/deep-report/team";
import { setAdsOn, setAdSpace, setAdStatus, setEnquiry } from "@/app/actions/audience";
import type { AdRow, Enquiry } from "@/lib/audience/data";
import { COUNTRY_CODES, countryName } from "@/lib/audience/places";
import { AD_POLICY } from "@/lib/audience/config";
import { num } from "@/components/audience/Charts";
import { AdForm } from "@/components/audience/Forms";
import { COMMUNITY } from "@/lib/community/config";
import { when } from "@/lib/community/data";

export const metadata: Metadata = { title: "Ads" };

export default function AdsPage() {
  return (
    <Suspense fallback={<p className="py-10 text-ink-quiet">Loading…</p>}>
      <Ads />
    </Suspense>
  );
}

const day = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" });

async function Ads() {
  const team = await teamMember();
  if (!team) return <p className="py-16 text-center text-ink-quiet">This page is for the team. <Link href="/signin">Sign in</Link></p>;
  const db = team.supabase;
  const [settings, ads, results, spaces, allowed, enquiries] = await Promise.all([
    db.from("ad_settings").select("ads_on").maybeSingle(),
    db.from("ads").select("id, advertiser, paid_by, headline, body, url, countries, spaces, starts_on, ends_on, status").order("created_at", { ascending: false }).limit(100),
    db.rpc("ad_results"),
    db.from("spaces").select("id, name").eq("status", "open").order("name"),
    db.from("ad_spaces").select("space_id"),
    db.from("ad_enquiries").select("id, business, contact, email, website, message, status, created_at").neq("status", "closed").order("created_at", { ascending: false }).limit(50),
  ]);
  const on = Boolean((settings.data as { ads_on: boolean } | null)?.ads_on);
  const list = (ads.data ?? []) as AdRow[];
  const totals = new Map(((results.data ?? []) as { ad_id: string; views: number; clicks: number; reports: number }[]).map((r) => [r.ad_id, r]));
  const open = (spaces.data ?? []) as { id: string; name: string }[];
  const ok = new Set(((allowed.data ?? []) as { space_id: string }[]).map((r) => r.space_id));
  const spaceName = new Map(open.map((s) => [s.id, s.name]));
  const asks = (enquiries.data ?? []) as Enquiry[];
  const today = new Date().toISOString().slice(0, 10);

  const card = "flex flex-col gap-3 rounded-3xl border border-line bg-surface p-5";
  const btn = "inline-flex min-h-11 items-center rounded-full border border-line-strong px-4 text-sm text-ink";
  const main = "inline-flex min-h-11 items-center rounded-full bg-accent-fill px-5 font-medium text-accent-ink";
  const state = (a: AdRow) =>
    a.status === "draft" ? "Draft, not showing" : a.status === "paused" ? "Paused" : a.status === "ended" || a.ends_on < today ? "Ended" : a.starts_on > today ? "Approved, starts later" : on ? "Showing now" : "Approved, but ads are switched off";
  const status = (a: AdRow, to: string, label: string, strong = false) => (
    <form action={setAdStatus}>
      <input type="hidden" name="ad" value={a.id} />
      <input type="hidden" name="status" value={to} />
      <button className={strong ? main : btn}>{label}</button>
    </form>
  );

  return (
    <div className="flex flex-col gap-8">
      <h1 className="font-display text-3xl font-light md:text-4xl">Ads</h1>

      <section className={card}>
        <h2 className="text-lg font-medium">{on ? "Ads are on" : "Ads are off"}</h2>
        <p className="text-sm text-ink-quiet">
          {on
            ? "Approved ads show once on the home feed, and in the spaces you’ve allowed below. Switching off hides every ad straight away."
            : "Members see no ads. Switch on once the privacy page members agreed to says there may be ads."}
        </p>
        <form action={setAdsOn}>
          <input type="hidden" name="on" value={on ? "no" : "yes"} />
          <button className={on ? btn : main}>{on ? "Switch ads off" : "Switch ads on"}</button>
        </form>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-medium">Messages from advertisers ({asks.length})</h2>
        {asks.length === 0 && <p className="text-ink-quiet">None waiting. They come from the <Link href="/advertise">advertise page</Link>.</p>}
        <ul className="flex flex-col gap-3">
          {asks.map((e) => (
            <li key={e.id} className={card}>
              <p><span className="font-medium">{e.business}</span> <span className="text-sm text-ink-faint">· {e.contact} · {when(e.created_at)}{e.status === "replied" ? " · replied" : ""}</span></p>
              <p className="whitespace-pre-line break-words text-ink-quiet">{e.message}</p>
              {e.website && <p className="break-all text-sm text-ink-faint">{e.website}</p>}
              <div className="flex flex-wrap items-center gap-2">
                <a href={`mailto:${encodeURIComponent(e.email)}`} className={`${btn} break-all no-underline`}>Email {e.email}</a>
                {(e.status === "new" ? ["replied", "closed"] : ["closed"]).map((s) => (
                  <form key={s} action={setEnquiry}>
                    <input type="hidden" name="enquiry" value={e.id} />
                    <input type="hidden" name="status" value={s} />
                    <button className={btn}>{s === "replied" ? "Mark as replied" : "Close"}</button>
                  </form>
                ))}
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-medium">Ads ({list.length})</h2>
        <details className={card}>
          <summary className="min-h-11 cursor-pointer content-center font-medium">Make an ad</summary>
          <p className="py-3 text-sm text-ink-quiet">We don’t take ads for: {AD_POLICY.never.map((n) => n[0].toLowerCase() + n.slice(1)).join("; ")}.</p>
          <AdForm countries={COUNTRY_CODES} spaces={open.filter((s) => ok.has(s.id))} today={today} />
        </details>
        <ul className="flex flex-col gap-3">
          {list.map((a) => {
            const t = totals.get(a.id);
            const over = a.status === "ended" || a.ends_on < today;
            return (
              <li key={a.id} className={card}>
                <p className="flex flex-wrap justify-between gap-2 text-sm"><span className="font-medium">{state(a)}</span><span className="text-ink-faint">{day(a.starts_on)} to {day(a.ends_on)}</span></p>
                <div>
                  <p className="text-lg font-medium">{a.headline}</p>
                  {a.body && <p className="text-ink-quiet">{a.body}</p>}
                  <p className="break-all text-sm text-ink-faint">{a.advertiser}{a.paid_by ? `, paid for by ${a.paid_by}` : ""} · {a.url}</p>
                </div>
                <p className="text-sm text-ink-quiet">
                  {a.countries.length ? a.countries.map(countryName).join(", ") : "Every country"} · {a.spaces.length ? a.spaces.map((s) => spaceName.get(s) ?? "a hidden space").join(", ") : "Home feed and spaces that allow ads"}
                </p>
                <p className="text-sm">
                  {num(t?.views ?? 0)} {t?.views === 1 ? "view" : "views"} · {num(t?.clicks ?? 0)} {t?.clicks === 1 ? "click" : "clicks"}{t?.views ? ` (${((100 * t.clicks) / t.views).toFixed(1)}%)` : ""}
                  {t?.reports ? <span className="font-medium"> · reported by {num(t.reports)} {t.reports === 1 ? "member" : "members"}</span> : null}
                </p>
                {!over && (
                  <div className="flex flex-wrap gap-2">
                    {a.status === "draft" && status(a, "live", "Approve", true)}
                    {a.status === "paused" && status(a, "live", "Resume")}
                    {a.status === "live" && status(a, "paused", "Pause")}
                    {status(a, "ended", a.status === "draft" ? "Discard" : "End for good")}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-medium">Which {COMMUNITY.spaces} can show ads</h2>
        <p className="text-sm text-ink-quiet">None can until you allow it. Keep ads out of {COMMUNITY.spaces} about health, pregnancy, money trouble or hard times, where an ad beside someone’s post would feel wrong and could say something private about them.</p>
        <ul className="flex flex-col divide-y divide-line rounded-3xl border border-line bg-surface">
          {open.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
              <span>{s.name} <span className="text-sm text-ink-faint">· {ok.has(s.id) ? "ads allowed" : "no ads"}</span></span>
              <form action={setAdSpace}>
                <input type="hidden" name="space" value={s.id} />
                <input type="hidden" name="on" value={ok.has(s.id) ? "no" : "yes"} />
                <button className={btn} aria-label={`${ok.has(s.id) ? "Stop" : "Allow"} ads in ${s.name}`}>{ok.has(s.id) ? "Stop ads" : "Allow ads"}</button>
              </form>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
