"use client";

import { useState, useSyncExternalStore } from "react";
import { BRANDS, COMFORT_KEY, NATURAL_THEME, applyComfort, readComfort, type Brand } from "@/lib/comfort";

const noop = () => () => {};

/** "Choose your look" — the same setting as Look in Comfort settings, offered up front. */
export function BrandPicker() {
  // The boot script has already set data-brand on <html>; read it after hydration.
  const current = useSyncExternalStore(
    noop,
    () => (document.documentElement.dataset.brand as Brand | undefined) ?? null,
    () => null,
  );
  const [picked, setBrand] = useState<Brand | null>(null);
  const brand = picked ?? current;

  function choose(b: Brand) {
    const next = { ...readComfort(), brand: b, theme: NATURAL_THEME[b] };
    setBrand(b);
    applyComfort(next);
    try {
      localStorage.setItem(COMFORT_KEY, JSON.stringify(next));
    } catch {}
  }

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-1 text-sm font-semibold text-ink">Choose your look</legend>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {BRANDS.map((b) => {
          const checked = brand === b.value;
          return (
            <label
              key={b.value}
              className={`flex min-h-16 cursor-pointer items-center gap-3 rounded-2xl border p-3 text-left ${checked ? "border-lavender bg-lavender-soft" : "border-line-strong"}`}
            >
              <input
                type="radio"
                name="brand-start"
                value={b.value}
                checked={checked}
                onChange={() => choose(b.value)}
                className="sr-only"
              />
              <span aria-hidden="true" className="size-10 shrink-0 rounded-xl border border-line" style={{ background: b.swatch }} />
              <span className="flex flex-col">
                <span className="text-sm font-medium text-ink">{b.label}</span>
                <span className="text-xs text-ink-faint">{b.hint}</span>
              </span>
            </label>
          );
        })}
      </div>
      <p className="text-xs text-ink-faint">You can change this any time in Comfort settings.</p>
    </fieldset>
  );
}
