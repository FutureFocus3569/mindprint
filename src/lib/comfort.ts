export type Brand = "aurora" | "pop" | "chrome";

export type ComfortSettings = {
  brand: Brand;
  theme: "light" | "dark";
  motion: "on" | "off";
  text: "normal" | "large" | "larger";
  font: "default" | "readable";
  stimulation: "normal" | "low";
};

export const COMFORT_KEY = "mindprint.comfort";

export const DEFAULT_COMFORT: ComfortSettings = {
  brand: "aurora",
  theme: "dark",
  motion: "on",
  text: "normal",
  font: "default",
  stimulation: "normal",
};

export function applyComfort(s: ComfortSettings) {
  const el = document.documentElement;
  el.dataset.brand = s.brand;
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
  const prefersStill = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  return {
    ...DEFAULT_COMFORT,
    motion: prefersStill ? "off" : "on",
  };
}

/** Aurora (the public look) is dark by default; light mode is one tap away in Comfort. */
export const BRANDS: { value: Brand; label: string; hint: string; swatch: string }[] = [
  { value: "aurora", label: "Aurora", hint: "Dark and glowing", swatch: "linear-gradient(135deg,#0e1024 30%,#7cf5d2 70%,#8c7cff)" },
  { value: "pop", label: "Bright Pop", hint: "Bold and playful", swatch: "linear-gradient(135deg,#ffffff 30%,#6b3cff 60%,#c5ff4a)" },
  { value: "chrome", label: "Soft Chrome", hint: "Silver and calm", swatch: "linear-gradient(135deg,#eef0f4 20%,#f3e9ff 50%,#e3f4ff 75%,#fff3ea)" },
];

/** Picking a look switches to the mode it was designed in; Comfort can still change it after. */
export const NATURAL_THEME: Record<Brand, ComfortSettings["theme"]> = { aurora: "dark", pop: "light", chrome: "light" };

/** Inline, dependency-free copy of readComfort + applyComfort for the <head>. */
export const COMFORT_BOOT_SCRIPT = `(function(){try{var d={brand:"aurora",theme:"dark",motion:"on",text:"normal",font:"default",stimulation:"normal"};var s=localStorage.getItem("${COMFORT_KEY}");var v=s?Object.assign(d,JSON.parse(s)):Object.assign(d,{motion:matchMedia("(prefers-reduced-motion: reduce)").matches?"off":"on"});var e=document.documentElement;for(var k in v){e.dataset[k]=v[k]}}catch(_){}})();`;
