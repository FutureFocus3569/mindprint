"use client";

import Link from "next/link";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { EvidenceTag } from "./EvidenceTag";
import { CHARACTERISTICS } from "@/lib/characteristics";

export function LibraryBrowser() {
  const params = useSearchParams();
  const [query, setQuery] = useState(params.get("q") ?? "");
  const q = query.trim().toLowerCase();
  const items = CHARACTERISTICS.filter((c) => !q || `${c.name} ${c.area} ${c.summary}`.toLowerCase().includes(q));

  return (
    <>
      <form role="search" onSubmit={(e) => e.preventDefault()} className="flex max-w-[760px] flex-col gap-2">
        <label htmlFor="q" className="text-sm font-medium text-ink-quiet">Search the library</label>
        <div className="flex min-h-14 items-center gap-2.5 rounded-full border border-line-strong bg-surface-solid px-5">
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="text-ink-faint"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
          <input id="q" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Try aphantasia, sensory, inner voice" className="min-w-0 flex-1 bg-transparent text-[17px] text-ink outline-none" />
        </div>
      </form>
      <p aria-live="polite" className="sr-only">{items.length} results</p>
      {items.length === 0 ? (
        <p className="text-lg text-ink-quiet">Nothing matches &ldquo;{query}&rdquo; yet. We add new pages every month.</p>
      ) : (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-5">
          {items.map((c) => (
            <li key={c.slug}>
              <Link href={`/library/${c.slug}`} className="flex h-full flex-col gap-3 rounded-[20px] border border-line bg-surface p-6 text-ink no-underline transition-colors hover:border-lavender">
                <span className="text-[13px] text-ink-faint">{c.area}</span>
                <span className="font-display text-2xl">{c.name}</span>
                <span className="flex-1 text-[15px] leading-relaxed text-ink-quiet">{c.summary}</span>
                <span className="flex flex-wrap items-center justify-between gap-2">
                  <EvidenceTag status={c.evidence} />
                  {!c.published && <span className="text-[13px] text-ink-faint">Page coming soon</span>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
