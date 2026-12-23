"use client";

import { useId, useState } from "react";
import type { Report, Row } from "@/lib/audience/data";
import { Bars, num } from "./Charts";

/** What advertisers see: rounded group totals, by country. The team previews the same thing before publishing. */
export function AudienceReport({ report }: { report: Report }) {
  const id = useId();
  const [country, setCountry] = useState("ALL");
  const place = report.places.find((p) => p.country === country) ?? report.places[0];
  if (!place) return <p className="text-ink-quiet">There aren’t enough members yet to show numbers safely.</p>;
  const everywhere = place.country === "ALL";
  const countries: Row[] = report.places.filter((p) => p.country !== "ALL").map((p) => ({ key: p.country, label: p.name, n: p.active }));
  const card = "flex flex-col gap-4 rounded-3xl border border-line bg-surface p-5";
  const group = (title: string, rows: Row[], of: number, note?: string) => (
    <section className={card}>
      <h3 className="font-semibold">{title}{note && <span className="block text-sm font-normal text-ink-faint">{note}</span>}</h3>
      {rows.length ? <Bars rows={rows} of={of} label={title} /> : <p className="text-sm text-ink-quiet">Not enough people here to show this yet.</p>}
    </section>
  );
  const sharing = place.shared ? `Of about ${num(place.shared)} members who chose to say` : undefined;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <p className="flex flex-col">
          <span className="text-4xl font-bold tracking-tight">{num(place.active)}</span>
          <span className="text-ink-quiet">members active in {report.days} days, {everywhere ? "everywhere" : place.name}</span>
        </p>
        <span className="flex flex-col gap-1">
          <label htmlFor={id} className="text-sm font-medium">Country</label>
          <select id={id} value={place.country} onChange={(e) => setCountry(e.target.value)} className="min-h-11 rounded-md border border-line-strong bg-white px-3 text-ink">
            {report.places.map((p) => <option key={p.country} value={p.country}>{p.name}</option>)}
          </select>
        </span>
      </div>
      <div className="grid items-start gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-4">
          {everywhere ? group("Countries", countries, place.active) : group("Regions", place.regions, place.active)}
          {group("Age", place.age, place.shared ?? 0, sharing)}
          {group("Gender", place.gender, place.shared ?? 0, sharing)}
        </div>
        {group("Interests", place.interests, place.shared ?? 0, sharing && `${sharing}. People can pick several.`)}
      </div>
      <p className="text-sm text-ink-faint">
        Numbers are rounded down to the nearest 10, and any group smaller than {report.minGroup} people is left out, so totals may not add up.
        Location is estimated from the internet connection.{report.madeAt ? ` Made ${new Date(report.madeAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}.` : ""}
      </p>
    </div>
  );
}
