import "server-only";
import { serverSupabase } from "@/lib/supabase/session";
import { AGE_BANDS, GENDERS } from "./config";
import { countryName, regionName } from "./places";

type DB = NonNullable<Awaited<ReturnType<typeof serverSupabase>>>;
type Dim = "regions" | "age" | "gender" | "interests";

/** The report exactly as the database makes it: already rounded, small groups already gone. */
export type RawReport = {
  min_group: number;
  days: number;
  made_at?: string;
  places: { country: string; active: number; shared: number | null; groups: Partial<Record<Dim, { key: string; n: number }[]>> }[];
};
export type Row = { key: string; label: string; n: number };
export type Report = {
  minGroup: number;
  days: number;
  madeAt: string | null;
  places: { country: string; name: string; active: number; shared: number | null; regions: Row[]; age: Row[]; gender: Row[]; interests: Row[] }[];
};

export type Interest = { slug: string; label: string };
export type MyAudience = { age_band: string | null; gender: string | null; interests: string[] };

export async function interestOptions(db: DB) {
  const { data } = await db.from("interest_options").select("slug, label").eq("active", true).order("sort");
  return (data ?? []) as Interest[];
}

/** Puts names on the codes, ready to show. */
export function readable(raw: RawReport | null, interests: Interest[] = []): Report | null {
  if (!raw) return null;
  const interest = new Map(interests.map((i) => [i.slug, i.label]));
  const age = AGE_BANDS.map((a) => a.value);
  const titled = (slug: string) => slug[0].toUpperCase() + slug.slice(1).replaceAll("-", " ").replace(/\btv\b/, "TV");
  return {
    minGroup: raw.min_group,
    days: raw.days,
    madeAt: raw.made_at ?? null,
    places: raw.places.map((p) => {
      const rows = (dim: Dim, name: (k: string) => string) => (p.groups[dim] ?? []).map((r) => ({ key: r.key, n: r.n, label: name(r.key) }));
      return {
        country: p.country,
        name: p.country === "ALL" ? "Everywhere" : countryName(p.country),
        active: p.active,
        shared: p.shared,
        regions: rows("regions", (k) => regionName(p.country, k)),
        age: rows("age", (k) => AGE_BANDS.find((a) => a.value === k)?.label ?? k).sort((a, b) => age.indexOf(a.key) - age.indexOf(b.key)),
        gender: rows("gender", (k) => GENDERS.find((g) => g.value === k)?.many ?? k),
        interests: rows("interests", (k) => interest.get(k) ?? titled(k)),
      };
    }),
  };
}

export async function publishedReport() {
  const db = await serverSupabase();
  if (!db) return null;
  const { data } = await db.rpc("published_audience");
  return readable(data as RawReport | null);
}

export type Overview = {
  members: number;
  active_30: number;
  active_7: number;
  active_today: number;
  joined_30: number;
  answered: number;
  places: { country: string; region: string; active: number; joined: number }[];
  days: { starts: string; active: number; joined: number }[];
  months: { starts: string; active: number; joined: number }[];
};

export type PickedAd = { id: string; advertiser: string; paid_by: string | null; headline: string; body: string; by_country: boolean; by_space: boolean };

export type AdRow = {
  id: string;
  advertiser: string;
  paid_by: string | null;
  headline: string;
  body: string;
  url: string;
  countries: string[];
  spaces: string[];
  starts_on: string;
  ends_on: string;
  status: "draft" | "live" | "paused" | "ended";
};
export type Enquiry = { id: string; business: string; contact: string; email: string; website: string; message: string; status: "new" | "replied" | "closed"; created_at: string };
