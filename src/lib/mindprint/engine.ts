import { DIMENSIONS, QUESTIONS, type Dimension } from "./questions";

/** Answers are 0 to 4 per question id. Missing means skipped. */
export type Answers = Record<string, number>;

export type Ring = { d: string; width: number; opacity: number; gradient: 0 | 1 | 2 };
export type Dot = { x: number; y: number; r: number; gradient: 0 | 1 | 2 };
export type Palette = [string, string, string][];
export type MindprintArt = { rings: Ring[]; dots: Dot[]; palette: Palette };

const SIZE = 600;
const CX = 300;
const CY = 290;

/** Small, fast, deterministic PRNG so the same answers always draw the same print. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashAnswers(answers: Answers) {
  const s = Object.keys(answers)
    .sort()
    .map((k) => `${k}:${answers[k]}`)
    .join("|");
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Average answer per dimension, 0 to 1; 0.5 when every question was skipped. */
export function dimensionLevels(answers: Answers): Record<Dimension, number> {
  const out = {} as Record<Dimension, number>;
  for (const d of DIMENSIONS) {
    const vals = QUESTIONS.filter((q) => q.dimension === d.id && answers[q.id] !== undefined).map((q) => answers[q.id]);
    out[d.id] = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length / 4 : 0.5;
  }
  return out;
}

const BASE_PALETTES: Palette = [
  ["#b3a6ff", "#8db8ff", "#c9ccd6"],
  ["#8e7cf0", "#5e9bff", "#e7c6f2"],
  ["#7fd6e8", "#9c8cf5", "#b8bcc8"],
];

function shiftHex(hex: string, amount: number) {
  // Rotate the colour slightly by blending toward warm or cool, keeping it in the brand family.
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const warm = amount > 0;
  const k = Math.abs(amount);
  const tr = warm ? 232 : 110, tg = warm ? 170 : 200, tb = warm ? 210 : 240;
  const mix = (a: number, t: number) => Math.round(a + (t - a) * k);
  return `#${[mix(r, tr), mix(g, tg), mix(b, tb)].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

function smoothClosedPath(pts: [number, number][]) {
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(i - 1, 0)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(i + 2, pts.length - 1)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d;
}

/**
 * Turns answers into a fingerprint-like artwork. Each dimension shapes one visual
 * quality, so different minds produce visibly different prints:
 * curiosity → number of rings, imagination → flow of the lines, attention → breaks,
 * senses → line weight, social → scattered points, emotions → colour warmth,
 * memory → fine detail, creativity → twist, processing → symmetry.
 */
export function generateMindprint(answers: Answers): MindprintArt {
  const L = dimensionLevels(answers);
  const rand = mulberry32(hashAnswers(answers) || 7);

  const ringCount = Math.round(16 + L.curiosity * 12);
  const spacing = 236 / ringCount;
  const flow = 0.02 + L.imagination * 0.05;
  const detail = 3 + Math.round(L.memory * 4);
  const twist = 0.2 + L.creativity * 0.6;
  const symmetry = 1.05 + (1 - L.processing) * 0.2;
  const breakMax = 0.3 + (1 - L.attention) * 0.9;

  const rings: Ring[] = [];
  for (let i = 0; i < ringCount; i++) {
    const r = 12 + i * spacing;
    const gapStart = rand() * Math.PI * 2;
    const gapLen = i < 2 ? 0.3 : 0.15 + rand() * breakMax;
    const phase = i * twist * 0.6;
    const pts: [number, number][] = [];
    const n = 64;
    for (let j = 0; j <= n; j++) {
      const t = gapStart + gapLen + ((Math.PI * 2 - gapLen) * j) / n;
      const rr = r * (1 + flow * Math.sin(3 * t + phase) + 0.018 * Math.sin(detail * t + phase * 1.7));
      pts.push([CX + rr * Math.cos(t), CY + rr * Math.sin(t) * symmetry]);
    }
    rings.push({
      d: smoothClosedPath(pts),
      width: (i % 3 === 0 ? 1.8 : 1.1) + L.senses * 0.9,
      opacity: Math.max(0.35, 0.95 - i * (0.5 / ringCount)),
      gradient: (i % 3) as 0 | 1 | 2,
    });
  }

  const dots: Dot[] = [];
  const dotCount = Math.round(8 + L.social * 30);
  for (let k = 0; k < dotCount; k++) {
    const i = 2 + Math.floor(rand() * (ringCount - 2));
    const r = 12 + i * spacing;
    const t = rand() * Math.PI * 2;
    const x = CX + r * Math.cos(t);
    const y = CY + r * Math.sin(t) * symmetry;
    if (x > 6 && x < SIZE - 6 && y > 6 && y < SIZE - 6) {
      dots.push({ x, y, r: [2, 2.5, 3.5][k % 3], gradient: (k % 3) as 0 | 1 | 2 });
    }
  }

  const warmth = (L.emotions - 0.5) * 0.5;
  const palette = BASE_PALETTES.map((p) => p.map((c) => shiftHex(c, warmth)) as [string, string, string]);

  return { rings, dots, palette };
}

export const MINDPRINT_VIEWBOX = `0 0 ${SIZE} ${SIZE}`;
