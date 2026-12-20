// Builds a Mindprint Deep Report as a printable HTML page.
// Ported from the reference renderer. The text comes only from the approved wording
// (with the team's edits applied) plus the buyer's own words. "personalNote" is the
// one free-written part, and the team reads it before the report is sent.
import { DIMENSIONS, QUESTIONS, SCALE_LABELS } from "@/lib/mindprint/questions";
import { generateMindprint, MINDPRINT_VIEWBOX } from "@/lib/mindprint/engine";
import { FOLLOW_UP, GUIDE_SECTIONS, withEdits, type Side } from "./content";

export type ReportInput = {
  name: string;
  country?: string;
  date?: string;
  answers: Record<string, number>;
  prompts?: Partial<Record<"energy" | "focus" | "wish" | "yourself", string>>;
  guideSections?: string[];
  personalNote?: string;
};

export function renderReport(input: ReportInput, edits: Map<string, Record<string, unknown> | null> = new Map()): string {
  const { passages, areas } = withEdits(edits);
  const guideSections = GUIDE_SECTIONS;
  const followUp = FOLLOW_UP;
  const answers = input.answers ?? {};
  const esc = (s: string = "") =>
    String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);
  const side = (v: number): Side => (v <= 1 ? "left" : v === 2 ? "middle" : "right");
  const strength = (v: number) => Math.abs(v - 2); // 2 = strongest lean, 0 = in between
  const dateText = new Date(input.date ?? Date.now()).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

  // Library pages to point to for each area (names only; links added once pages are published).
  const LIBRARY: Record<string, string> = {
    imagination: "Aphantasia and hyperphantasia",
    inner: "Anendophasia (thinking without an inner voice) and interoception",
    memory: "Memory differences and prosopagnosia",
    senses: "Sensory sensitivity and misophonia",
    attention: "Monotropism",
    processing: "Conceptual thinking",
    emotions: "Alexithymia",
  };

  // Where to look for support, by country. Information, not a recommendation. Needs checking per country.
  const SUPPORT: Record<string, string> = {
    "New Zealand": "If you'd like to explore an assessment or find support, your GP is a good first step. Autism New Zealand and ADHD New Zealand also share information and local support.",
    Australia: "If you'd like to explore an assessment or find support, your GP is a good first step. Autism Awareness Australia and ADHD Australia share information and local support.",
    "United Kingdom": "If you'd like to explore an assessment or find support, your GP is a good first step. The National Autistic Society and ADHD UK share information and local support.",
    "United States": "If you'd like to explore an assessment or find support, a primary care provider is a good first step. The Autistic Self Advocacy Network and CHADD share information and support.",
  };
  const supportText =
    SUPPORT[input.country ?? ""] ??
    "If you'd like to explore an assessment or find support, a local doctor or health service is a good first step. National autism and ADHD organisations in your country often share information and support.";

  // ---------- Mindprint artwork ----------
  function artSvg(id: string) {
    const art = generateMindprint(answers);
    const dirs = [
      'x1="0" y1="0" x2="1" y2="1"',
      'x1="1" y1="0" x2="0" y2="1"',
      'x1="0" y1="1" x2="1" y2="0"',
    ];
    const defs = art.palette
      .map((s, i) => `<linearGradient id="${id}g${i}" ${dirs[i]}><stop offset="0" stop-color="${s[0]}"/><stop offset="0.55" stop-color="${s[1]}"/><stop offset="1" stop-color="${s[2]}"/></linearGradient>`)
      .join("");
    const rings = art.rings
      .map((r) => `<path d="${r.d}" fill="none" stroke="url(#${id}g${r.gradient})" stroke-width="${r.width.toFixed(2)}" stroke-opacity="${r.opacity.toFixed(2)}" stroke-linecap="round"/>`)
      .join("");
    const dots = art.dots
      .map((d) => `<circle cx="${d.x.toFixed(1)}" cy="${d.y.toFixed(1)}" r="${d.r}" fill="url(#${id}g${d.gradient})"/>`)
      .join("");
    return `<svg viewBox="${MINDPRINT_VIEWBOX}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(input.name)}'s Mindprint"><defs>${defs}</defs>${rings}${dots}</svg>`;
  }

  // ---------- Sections ----------
  const areaQuestions = (areaId: string) => QUESTIONS.filter((q) => q.dimension === areaId);

  function areaSide(areaId: string): { pos: number; side: Side } | null {
    const vals = areaQuestions(areaId).map((q) => answers[q.id]).filter((v) => v !== undefined);
    if (!vals.length) return null;
    const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
    return { pos: avg / 4, side: avg < 1.6 ? "left" : avg > 2.4 ? "right" : "middle" };
  }

  function glanceRows() {
    return DIMENSIONS.map((d) => {
      const a = areaSide(d.id);
      if (!a) return "";
      const qs = areaQuestions(d.id);
      return `<div class="glance-row">
        <div class="glance-name">${esc(d.name)}</div>
        <div class="glance-text">${esc(areas[d.id].glance[a.side])}</div>
        <div class="track" aria-hidden="true"><span style="left:${(4 + a.pos * 92).toFixed(0)}%"></span></div>
        <div class="poles"><span>${esc(qs[0].left)}</span><span>${esc(qs[0].right)}</span></div>
      </div>`;
    }).join("");
  }

  function chapter(d: { id: string; name: string }, i: number) {
    const qs = areaQuestions(d.id).filter((q) => answers[q.id] !== undefined);
    if (!qs.length) return "";
    const items = qs
      .map((q) => {
        const v = answers[q.id];
        const p = passages[q.id][side(v)];
        const chosen = v === 2 ? `somewhere in between "${q.left}" and "${q.right}"` : `${SCALE_LABELS[v].toLowerCase().replace("the left", `"${q.left}"`).replace("the right", `"${q.right}"`)}`;
        return `<div class="item">
          <p class="you-said"><span>You said</span> ${esc(q.prompt.replace("…", ""))}: ${esc(chosen)}.</p>
          <p>${esc(p.experience)}</p>
          <p class="try"><span>Something to try</span> ${esc(p.tryThis)}</p>
        </div>`;
      })
      .join("");
    const lib = LIBRARY[d.id] ? `<p class="lib"><span>In the Mindprint library</span> ${esc(LIBRARY[d.id])}</p>` : "";
    const a = areaSide(d.id)!;
    const famSide = a.side === "middle" ? (a.pos < 0.5 ? "left" : "right") : a.side;
    const fam = areas[d.id].familiar?.[famSide];
    const familiar = fam ? `<p class="familiar"><span>Sound familiar?</span> ${esc(fam)}</p>` : "";
    return `<section class="chapter">
      <p class="eyebrow">Area ${i + 1} of 12</p>
      <h2>${esc(d.name)}</h2>
      <p class="intro">${esc(areas[d.id].intro)}</p>
      ${familiar}${items}${lib}
    </section>`;
  }

  function energyBullets() {
    // The strongest leans, in the person's own answers, as a reminder of what costs and gives energy.
    const picks = QUESTIONS.filter((q) => answers[q.id] === 0 || answers[q.id] === 4)
      .filter((q) => ["senses", "social", "attention", "inner"].includes(q.dimension))
      .slice(0, 5)
      .map((q) => `<li>${esc(passages[q.id][side(answers[q.id])].tellOthers)}</li>`)
      .join("");
    return picks ? `<p class="small-label">From your answers</p><ul>${picks}</ul>` : "";
  }

  function guide() {
    const chosen = input.guideSections ?? Object.keys(guideSections).concat("wish");
    const blocks = Object.entries(guideSections)
      .filter(([key]) => chosen.includes(key))
      .map(([key, title]) => {
        const lines = QUESTIONS.filter((q) => passages[q.id].guide === key && answers[q.id] !== undefined && answers[q.id] !== 2)
          .sort((a, b) => strength(answers[b.id]) - strength(answers[a.id]))
          .slice(0, 3)
          .map((q) => `<li>${esc(passages[q.id][side(answers[q.id])].tellOthers)}</li>`)
          .join("");
        return lines ? `<div class="guide-block"><h3>${esc(title)}</h3><ul>${lines}</ul></div>` : "";
      })
      .join("");
    const wish = chosen.includes("wish") && input.prompts?.wish
      ? `<div class="guide-block wide"><h3>Please know</h3><p>${esc(input.prompts.wish)}</p></div>`
      : "";
    return `<section class="guide page-break">
      <p class="eyebrow">Yours to share</p>
      <h2>How my mind works</h2>
      <p class="guide-sub">${esc(input.name)} · A guide for the people in my life</p>
      <div class="guide-grid">${blocks}${wish}</div>
      <p class="guide-foot">Written from my own Mindprint. It describes how I experience things, not a diagnosis.</p>
    </section>`;
  }

  const promptQ = Object.fromEntries(followUp.prompts.map((p) => [p.id, p.question]));
  const quote = (id: keyof NonNullable<ReportInput["prompts"]>) => (input.prompts?.[id] ? `<blockquote><p class="q">${esc(promptQ[id])}</p><p>"${esc(input.prompts[id])}"</p></blockquote>` : "");

  return `<!doctype html>
  <html lang="en"><head><meta charset="utf-8"><title>Mindprint Deep Report · ${esc(input.name)}</title>
  <style>
  @font-face{font-family:SG;src:url(/fonts/report/space-grotesk-latin-300-normal.woff2) format("woff2");font-weight:300}
  @font-face{font-family:SG;src:url(/fonts/report/space-grotesk-latin-400-normal.woff2) format("woff2");font-weight:400}
  @font-face{font-family:SG;src:url(/fonts/report/space-grotesk-latin-500-normal.woff2) format("woff2");font-weight:500}
  @page{size:A4;margin:18mm 18mm 20mm}
  @page full{margin:0}
  *{box-sizing:border-box}
  body{margin:0;font-family:SG,system-ui,sans-serif;font-weight:400;color:#12142B;background:#F4F5FB;font-size:10.5pt;line-height:1.55}
  h1,h2,h3{font-weight:300;letter-spacing:-0.01em;line-height:1.08;margin:0}
  h2{font-size:26pt;margin:2pt 0 10pt}
  h3{font-size:12pt;font-weight:500;margin-bottom:4pt}
  p{margin:0 0 7pt}
  .eyebrow,.small-label{font-size:8.5pt;text-transform:uppercase;letter-spacing:.08em;color:#5B4BE0;font-weight:500;margin:0}
  .page-break{break-before:page}
  /* cover */
  .cover{page:full;height:296mm;width:210mm;background:#0E1024;color:#EEF0FF;padding:22mm 20mm;display:flex;flex-direction:column;position:relative;overflow:hidden}
  .cover .glow{position:absolute;left:50%;top:44%;width:190mm;height:190mm;transform:translate(-50%,-50%);background:radial-gradient(circle,rgba(124,245,210,.28) 0%,rgba(140,124,255,.22) 40%,#0E1024 72%)}
  .cover .art{position:absolute;left:50%;top:44%;width:120mm;transform:translate(-50%,-50%)}
  .cover .wordmark{font-weight:500;font-size:13pt;position:relative}
  .cover .bottom{margin-top:auto;position:relative}
  .cover .eyebrow{color:#8C7CFF}
  .cover h1{font-size:34pt;margin:6pt 0 12pt;max-width:150mm}
  .cover .meta{color:#C2C6E8;font-size:11pt}
  /* body */
  .lead{font-size:13pt;font-weight:300;line-height:1.45}
  .note{background:#fff;border-radius:12pt;padding:14pt 16pt;margin:12pt 0;border:1px solid #E2E4F2}
  .note p:last-child{margin:0}
  .read{display:grid;grid-template-columns:1fr 1fr;gap:6pt 18pt;margin:10pt 0 4pt;font-size:9.5pt;color:#3A3D5C}
  .glance-row{display:grid;grid-template-columns:30mm 1fr;column-gap:10pt;padding:3pt 0;font-size:9.4pt;line-height:1.4;border-top:1px solid #E2E4F2;break-inside:avoid}
  .glance-name{font-weight:500;grid-row:span 3}
  .track{height:4pt;border-radius:4pt;background:linear-gradient(90deg,#d8dcf3,#cfc9ff);position:relative;margin:3pt 0 1pt}
  .track span{position:absolute;top:50%;width:10pt;height:10pt;border-radius:50%;background:#5B4BE0;transform:translate(-50%,-50%);box-shadow:0 0 0 3pt rgba(91,75,224,.18)}
  .poles{display:flex;justify-content:space-between;font-size:8pt;color:#6B6F91}
  blockquote{margin:8pt 0;padding:8pt 12pt;border-left:3pt solid #7CF5D2;background:#fff;border-radius:0 8pt 8pt 0}
  blockquote .q{font-size:8.5pt;color:#6B6F91;margin-bottom:3pt}
  blockquote p:last-child{margin:0}
  ul{margin:4pt 0 8pt;padding-left:14pt}
  li{margin-bottom:3pt}
  .chapter{break-before:page}
  .chapter .intro{font-size:11.5pt;font-weight:300;color:#2A2D4A;margin-bottom:10pt}
  .item{padding:9pt 0;border-top:1px solid #E2E4F2;break-inside:avoid}
  .you-said{font-size:9.5pt;color:#3A3D5C}
  .you-said span,.try span,.lib span{display:block;font-size:8pt;text-transform:uppercase;letter-spacing:.08em;color:#5B4BE0;font-weight:500;margin-bottom:1pt}
  .try{background:#ECEBFF;border-radius:8pt;padding:7pt 10pt;margin-top:4pt}
  .lib{margin-top:8pt;font-size:9.5pt}
  .familiar{font-style:italic;color:#2A2D4A;background:#E6FBF5;border-radius:8pt;padding:8pt 11pt;margin-bottom:8pt}
  .familiar span{display:block;font-style:normal;font-size:8pt;text-transform:uppercase;letter-spacing:.08em;color:#0f8f73;font-weight:500;margin-bottom:1pt}
  /* guide */
  .guide{page:full;background:#0E1024;color:#EEF0FF;padding:16mm 18mm;height:296mm;overflow:hidden}
  .guide .eyebrow{color:#8C7CFF}
  .guide h2{font-size:30pt}
  .guide-sub{color:#C2C6E8;margin-bottom:14pt}
  .guide-grid{display:grid;grid-template-columns:1fr 1fr;gap:10pt}
  .guide-block{background:#171A33;border:1px solid #262A4A;border-radius:12pt;padding:11pt 13pt;break-inside:avoid}
  .guide-block.wide{grid-column:span 2;border-color:#3A3F6B}
  .guide-block h3{color:#7CF5D2}
  .guide-block ul{padding-left:12pt;margin:0}
  .guide-block li,.guide-block p{color:#EEF0FF;font-size:9.4pt;line-height:1.45}
  .guide-foot{color:#9EA3CC;font-size:8.5pt;margin-top:12pt}
  .end{break-before:page}
  .small{font-size:9pt;color:#3A3D5C}
  </style></head>
  <body>

  <section class="cover">
    <div class="glow"></div>
    <div class="art">${artSvg("c")}</div>
    <div class="wordmark">Mindprint</div>
    <div class="bottom">
      <p class="eyebrow">Deep Report</p>
      <h1>A portrait of your mind, in your own words</h1>
      <p class="meta">Prepared for ${esc(input.name)} · ${esc(dateText)}</p>
    </div>
  </section>

  <section class="page-break">
    <p class="eyebrow">Welcome</p>
    <h2>Hello, ${esc(input.name)}</h2>
    ${input.personalNote ? `<div class="note"><p class="lead">${esc(input.personalNote)}</p></div>` : ""}
    <h3>How to read this report</h3>
    <div class="read">
      <p>This report reflects what you told us on ${esc(dateText)}. It describes your experiences in your own terms, and it can change as you do.</p>
      <p>It is not a diagnosis or a test, and there are no scores. Nothing here says you are, or might be, autistic, ADHD or anything else.</p>
      <p>Where we mention named characteristics such as aphantasia, it's so you can read more if you're curious, not to label you.</p>
      <p>The ideas to try are everyday suggestions, not medical advice. Keep what's useful and leave the rest.</p>
    </div>
  </section>

  <section class="page-break">
    <p class="eyebrow">At a glance</p>
    <h2>Your mind across twelve areas</h2>
    <p class="small">Each line shows where your answers in that area mostly sat, between two ways of being that are both described positively.</p>
    ${glanceRows()}
  </section>

  <section class="page-break">
    <p class="eyebrow">Energy</p>
    <h2>What gives you energy, and what drains it</h2>
    ${quote("energy")}${quote("focus")}${quote("yourself")}
    ${energyBullets()}
  </section>

  ${DIMENSIONS.map(chapter).join("")}

  ${guide()}

  <section class="end">
    <p class="eyebrow">Keep exploring</p>
    <h2>Questions to carry with you</h2>
    <ul>
      <li>Which parts of this report felt most like you, and which didn't fit?</li>
      <li>What is one small change that would make your days fit your mind a little better?</li>
      <li>Who in your life would you like to share your "How my mind works" guide with?</li>
    </ul>
    <p>You can revisit your Mindprint any time. Many people find their answers shift with seasons of life.</p>
    <h3 style="margin-top:14pt">Support and information</h3>
    <p class="small">${esc(supportText)} If you're ever in crisis or feel unsafe, please contact your local emergency number or a crisis line straight away.</p>
    <h3 style="margin-top:14pt">About the research</h3>
    <p class="small">Named characteristics in this report link to pages in the Mindprint library, where each page lists its research sources and shows how well established the idea is, from clinical to emerging.</p>
  </section>
  </body></html>`;
}
