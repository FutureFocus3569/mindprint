import { WAVELENGTHS, type Wavelength } from "./sample";

/**
 * Preview matching: words plus a small synonym map, so "my brain forgets to eat" finds Body signals.
 * The real version will match on meaning (text embeddings in Supabase), not just shared words.
 */
const GROUPS = [
  ["cook", "cooking", "food", "meal", "meals", "recipe", "recipes", "kitchen", "eating", "dinner", "safe"],
  ["draw", "drawing", "paint", "painting", "art", "artist", "sketch", "create", "creative", "faces"],
  ["aphantasia", "picture", "imagine", "imagery", "visualise", "visualize", "mind's", "minds", "eye"],
  ["adhd", "attention", "focus", "hyperfocus", "distracted"],
  ["hunger", "hungry", "eat", "forget", "forgets", "forgetting", "thirst", "thirsty", "signals", "interoception", "body", "notice", "noticing"],
  ["autism", "autistic", "asd"],
  ["sensory", "noise", "noisy", "sound", "sounds", "light", "lights", "texture", "textures", "overload", "loud", "misophonia"],
  ["diagnosis", "diagnosed", "late", "adult", "identified", "finding", "realised", "realized"],
  ["interest", "interests", "special", "obsession", "infodump", "dumping", "monotropism", "tunnel"],
  ["quiet", "calm", "rest", "lonely", "company", "tired", "burnout"],
];
const STOP = new Set(["the", "and", "for", "with", "about", "when", "your", "you", "that", "this", "who", "are", "how", "what", "people", "talk", "a", "to", "of", "in", "my", "i", "it", "is", "on", "or", "easy", "things", "stuff", "like", "just", "really", "get", "make", "good", "best", "help", "anyone", "else"]);

function words(text: string) {
  return text.toLowerCase().replace(/[^a-z0-9' ]+/g, " ").split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));
}
function expand(ws: string[]) {
  const out = new Set(ws);
  for (const w of ws) for (const g of GROUPS) if (g.includes(w)) g.forEach((x) => out.add(x));
  return out;
}

const SIZE_WEIGHT = { busy: 0.3, growing: 0.15, small: 0 };

export function similarWavelengths(text: string, limit = 3): Wavelength[] {
  const mine = expand(words(text));
  if (mine.size === 0) return [];
  return WAVELENGTHS.map((w) => {
    const theirs = expand(words(`${w.name} ${w.about} ${w.keywords}`));
    let hits = 0;
    for (const x of mine) if (theirs.has(x)) hits++;
    return { w, score: hits ? hits + SIZE_WEIGHT[w.activity] : 0 };
  })
    .filter((r) => r.score >= 1)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((r) => r.w);
}

/** Topics that always get a person to look before they go live. Everything else starts instantly. */
const NEEDS_A_LOOK = [/\bcure\b/, /\btreat(ment)?s?\b/, /\bfix(ing)?\b.*\b(autis|adhd)/, /\bsuicid/, /\bself[- ]?harm/, /\bpro[- ]?ana\b/, /\bstarv/, /\bweight loss\b/, /\bdiet pills?\b/, /\bsupplements?\b/, /\bdating\b/, /\bhook ?up\b/, /\bsell(ing)?\b/, /\bmlm\b/];

export function needsALook(text: string) {
  const t = text.toLowerCase();
  return NEEDS_A_LOOK.some((r) => r.test(t));
}

/** Preview "Help me word it": tidies a rough idea into a name and one line. The real version uses AI and stays editable. */
export function wordIt(about: string, who: string) {
  const clean = about.trim().replace(/[.!?]+$/, "");
  const name = clean
    .split(/\s+/)
    .slice(0, 5)
    .join(" ")
    .replace(/^\w/, (c) => c.toUpperCase());
  const forWho = who.trim() ? who.trim().replace(/[.!?]+$/, "") : "anyone who relates";
  return { name, description: `A place for ${forWho.charAt(0).toLowerCase() + forWho.slice(1)} to talk about ${clean.charAt(0).toLowerCase() + clean.slice(1)}.` };
}

export const DRAFT_KEY = "mindprint.draft";
