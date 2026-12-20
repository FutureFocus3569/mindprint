"use client";

import { useRef, useState } from "react";
import {
  BRANDS,
  NATURAL_THEME,
  type Brand,
  applyComfort,
  COMFORT_KEY,
  DEFAULT_COMFORT,
  readComfort,
  type ComfortSettings,
} from "@/lib/comfort";

type Option<K extends keyof ComfortSettings> = {
  key: K;
  legend: string;
  choices: { value: ComfortSettings[K]; label: string }[];
};

const GROUPS = [
  { key: "brand", legend: "Look", choices: BRANDS.map((b) => ({ value: b.value, label: b.label })) },
  { key: "theme", legend: "Colour", choices: [{ value: "light", label: "Light" }, { value: "dark", label: "Dark" }] },
  { key: "motion", legend: "Motion", choices: [{ value: "on", label: "Gentle motion" }, { value: "off", label: "No motion" }] },
  { key: "text", legend: "Text size", choices: [{ value: "normal", label: "Normal" }, { value: "large", label: "Large" }, { value: "larger", label: "Larger" }] },
  { key: "font", legend: "Font", choices: [{ value: "default", label: "Standard" }, { value: "readable", label: "Extra readable" }] },
  { key: "stimulation", legend: "Visual calm", choices: [{ value: "normal", label: "Standard" }, { value: "low", label: "Low stimulation" }] },
] as Option<keyof ComfortSettings>[];

export function ComfortButton() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [settings, setSettings] = useState<ComfortSettings>(DEFAULT_COMFORT);


  function update<K extends keyof ComfortSettings>(key: K, value: ComfortSettings[K]) {
    const next = { ...settings, [key]: value };
    if (key === "brand") next.theme = NATURAL_THEME[value as Brand];
    setSettings(next);
    applyComfort(next);
    try {
      localStorage.setItem(COMFORT_KEY, JSON.stringify(next));
    } catch {}
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setSettings(readComfort());
          dialog.current?.showModal();
        }}
        aria-label="Comfort settings: colour, motion, text size and font"
        className="flex min-h-11 items-center gap-2 rounded-full border border-line-strong bg-transparent px-3.5 text-sm text-ink"
      >
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1" />
        </svg>
        <span className="hidden sm:inline">Comfort</span>
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="comfort-title"
        className="m-auto w-[min(92vw,460px)] rounded-3xl border border-line bg-surface-solid p-0 text-ink backdrop:bg-black/40"
      >
        <div className="flex flex-col gap-6 p-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id="comfort-title" className="font-display text-2xl">Comfort settings</h2>
              <p className="mt-1 text-sm text-ink-faint">Saved on this device. Change them any time.</p>
            </div>
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              aria-label="Close comfort settings"
              className="flex size-11 items-center justify-center rounded-full border border-line-strong text-ink"
            >
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 6l12 12M18 6L6 18" /></svg>
            </button>
          </div>
          {GROUPS.map((g) => (
            <fieldset key={g.key} className="flex flex-col gap-2">
              <legend className="mb-2 text-sm font-semibold">{g.legend}</legend>
              <div className="flex flex-wrap gap-2">
                {g.choices.map((c) => {
                  const id = `${g.key}-${c.value}`;
                  const checked = settings[g.key] === c.value;
                  return (
                    <label
                      key={id}
                      htmlFor={id}
                      className={`flex min-h-11 cursor-pointer items-center rounded-full border px-4 text-sm ${checked ? "border-lavender bg-lavender-soft font-medium" : "border-line-strong"}`}
                    >
                      <input
                        id={id}
                        type="radio"
                        name={g.key}
                        value={c.value}
                        checked={checked}
                        onChange={() => update(g.key, c.value)}
                        className="sr-only"
                      />
                      {g.key === "brand" && (
                        <span
                          aria-hidden="true"
                          className="mr-2 size-4 rounded-full border border-line-strong"
                          style={{ background: BRANDS.find((b) => b.value === c.value)?.swatch }}
                        />
                      )}
                      {c.label}
                    </label>
                  );
                })}
              </div>
            </fieldset>
          ))}
        </div>
      </dialog>
    </>
  );
}
