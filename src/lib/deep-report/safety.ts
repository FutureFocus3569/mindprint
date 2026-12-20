/**
 * Checks text that isn't from the approved wording (the buyer's answers and the
 * personal note) before a report is sent. It highlights, it never blocks:
 * a person on the team always decides.
 */
export type Flag = { level: "care" | "wording"; where: string; text: string; why: string };

const CARE: [RegExp, string][] = [
  [/\b(suicid\w*|kill (my|him|her)self|end (it|my life)|self[- ]?harm\w*|cutting myself|don'?t want to (live|be here))\b/i, "They may be going through something serious. Consider writing to them with support information before or alongside the report."],
  [/\b(abuse[ds]?|assault\w*|unsafe at home)\b/i, "They mention harm or feeling unsafe. Consider including support information."],
];

const WORDING: [RegExp, string][] = [
  [/\byou (are|have|might have|may have|probably have|seem to have) (autism|adhd|add|ocd|dyslexia|dyspraxia|aphantasia|alexithymia|prosopagnosia|a disorder|a condition)\b/i, "Sounds like a diagnosis. Mindprint never tells someone what they are."],
  [/\b(diagnos\w*|disorder|symptom\w*|deficit|impair\w*|patholog\w*)\b/i, "Medical wording. Use plain, neutral words instead."],
  [/\b(you should see a (doctor|psychiatrist|psychologist)|get (tested|assessed))\b/i, "Sounds like medical advice. The report already points to support gently."],
  [/\b(cure|treat(ment)?|medicat\w*|supplement\w*)\b/i, "Health claims or treatment talk. Leave this out of reports."],
  [/\b(more|less) (than|compared to) (most|other) people\b|\bnormal people\b/i, "Compares them with other people. Reports describe, they don't compare."],
];

export function checkText(where: string, text?: string | null): Flag[] {
  if (!text) return [];
  const flags: Flag[] = [];
  for (const [re, why] of CARE) {
    const m = text.match(re);
    if (m) flags.push({ level: "care", where, text: m[0], why });
  }
  for (const [re, why] of WORDING) {
    const m = text.match(re);
    if (m) flags.push({ level: "wording", where, text: m[0], why });
  }
  return flags;
}

export function checkOrder(order: { prompts?: Record<string, unknown> | null; personal_note?: string | null }): Flag[] {
  const prompts = order.prompts ?? {};
  return [
    ...["energy", "focus", "wish", "yourself"].flatMap((k) => checkText(`Their answer: ${k}`, prompts[k] as string | undefined)),
    ...checkText("Personal note", order.personal_note),
  ];
}
