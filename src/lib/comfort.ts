export type ComfortSettings = {
  theme: "light" | "dark";
  motion: "on" | "off";
  text: "normal" | "large" | "larger";
  font: "default" | "readable";
  stimulation: "normal" | "low";
};

export const COMFORT_KEY = "mindprint.comfort";

export const DEFAULT_COMFORT: ComfortSettings = {
  theme: "light",
  motion: "on",
  text: "normal",
  font: "default",
  stimulation: "normal",
};

export function applyComfort(s: ComfortSettings) {
  const el = document.documentElement;
  el.dataset.theme = s.theme;
  el.dataset.motion = s.motion;
  el.dataset.text = s.text;
  el.dataset.font = s.font;
  el.dataset.stimulation = s.stimulation;
}

export function readComfort(): ComfortSettings {
  try {
    const raw = localStorage.getItem(COMFORT_KEY);
    if (raw) return { ...DEFAULT_COMFORT, ...JSON.parse(raw) };
  } catch {}
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const prefersStill = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  return {
    ...DEFAULT_COMFORT,
    theme: prefersDark ? "dark" : "light",
    motion: prefersStill ? "off" : "on",
  };
}

/** Inline, dependency-free copy of readComfort + applyComfort for the <head>. */
export const COMFORT_BOOT_SCRIPT = `(function(){try{var d={theme:"light",motion:"on",text:"normal",font:"default",stimulation:"normal"};var s=localStorage.getItem("${COMFORT_KEY}");var v=s?Object.assign(d,JSON.parse(s)):Object.assign(d,{theme:matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light",motion:matchMedia("(prefers-reduced-motion: reduce)").matches?"off":"on"});var e=document.documentElement;for(var k in v){e.dataset[k]=v[k]}}catch(_){}})();`;
