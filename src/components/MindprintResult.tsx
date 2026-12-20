"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { getCharacteristic } from "@/lib/characteristics";
import type { MindprintArt as Art } from "@/lib/mindprint/engine";
import { MindprintArt } from "./MindprintArt";
import { WaitlistForm } from "./WaitlistForm";
import { PREVALENCE } from "@/lib/prevalence";

type Props = {
  art: Art;
  traits: string[];
  hiddenOnCard: string[];
  headline: string;
  onToggleCard: (slug: string) => void;
  onEdit: () => void;
  onDelete: () => void;
};

export function MindprintResult({ art, traits, hiddenOnCard, headline, onToggleCard, onEdit, onDelete }: Props) {
  const artWrap = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [status, setStatus] = useState("");
  const title = headline.trim() ? `A mind that ${headline.trim().replace(/\.$/, "")}.` : "A mind of its own.";
  const shown = traits.filter((t) => !hiddenOnCard.includes(t));

  useEffect(() => {
    heading.current?.focus();
  }, []);

  async function downloadCard() {
    const svg = artWrap.current?.querySelector("svg");
    if (!svg) return;
    setStatus("Making your card…");
    const W = 1080, H = 1350;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d")!;
    // Share cards always use Aurora, Mindprint's public look.
    ctx.fillStyle = "#0e1024";
    ctx.fillRect(0, 0, W, H);
    const glow = ctx.createRadialGradient(W / 2, 560, 40, W / 2, 560, 560);
    glow.addColorStop(0, "rgba(124,245,210,0.30)");
    glow.addColorStop(0.45, "rgba(140,124,255,0.22)");
    glow.addColorStop(1, "#0e1024");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    const xml = new XMLSerializer().serializeToString(svg);
    const img = new Image();
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`;
    await img.decode();
    ctx.drawImage(img, 140, 140, 800, 800);

    await document.fonts.ready;
    ctx.textAlign = "center";
    ctx.fillStyle = "#eef0ff";
    ctx.font = '400 58px "Space Grotesk Variable", system-ui, sans-serif';
    wrapText(ctx, title, W / 2, 1040, 900, 66);
    ctx.fillStyle = "#7cf5d2";
    ctx.font = '500 30px "Space Grotesk Variable", system-ui, sans-serif';
    const names = shown.map((s) => getCharacteristic(s)?.name).filter(Boolean).join("  ·  ");
    if (names) wrapText(ctx, names, W / 2, 1200, 940, 40);
    ctx.fillStyle = "#9ea3cc";
    ctx.font = '400 26px "Space Grotesk Variable", system-ui, sans-serif';
    ctx.fillText("My Mindprint  ·  self-described, not a diagnosis", W / 2, 1300);

    const a = document.createElement("a");
    a.download = "my-mindprint.png";
    a.href = canvas.toDataURL("image/png");
    a.click();
    setStatus("Your card has downloaded.");
  }

  return (
    <div data-theme="dark" className="bg-page text-ink">
      <main className="mx-auto flex max-w-[1240px] flex-wrap items-start gap-14 px-6 pb-20 pt-8 sm:px-8">
        <div className="flex min-w-0 flex-[1_1_480px] flex-col items-center gap-5">
          <div ref={artWrap} className="halo flex aspect-square w-full max-w-[600px] items-center justify-center rounded-full">
            <MindprintArt art={art} label="Your Mindprint: iridescent fingerprint-like lines drawn from your answers" className="breathe size-[90%]" />
          </div>
          <p className="max-w-[460px] text-center text-sm leading-relaxed text-ink-faint">
            Drawn from your answers. The same answers always draw the same Mindprint, and no one else’s will match it.
          </p>
        </div>

        <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-7">
          <div className="flex flex-col gap-3">
            <span className="text-[13px] font-medium uppercase tracking-[0.08em] text-lavender">Your Mindprint</span>
            <h1 ref={heading} tabIndex={-1} className="font-display text-5xl font-light leading-[1.05] outline-none">{title}</h1>
            <a
              href="#find-people"
              className="wash mt-2 flex items-center justify-between gap-4 rounded-2xl px-5 py-4 text-ink no-underline"
            >
              <span className="flex flex-col">
                <span className="font-semibold">Find your Mind Twin</span>
                <span className="text-sm text-ink-quiet">Someone whose mind works like yours. Free, and takes 20 seconds.</span>
              </span>
              <span aria-hidden="true" className="text-xl text-lavender">↓</span>
            </a>
            <p className="text-[17px] text-ink-quiet">
              {headline.trim() ? "Your own words." : "Add your own words any time."}{" "}
              <button type="button" onClick={onEdit} className="underline">Change my answers</button>
            </p>
          </div>

          <fieldset className="flex flex-col rounded-[20px] border border-line bg-surface-solid p-6">
            <legend className="px-2 text-[15px] font-semibold">What you described, and what your card shows</legend>
            {traits.length === 0 && (
              <p className="py-3 text-[15px] text-ink-quiet">
                You haven’t added any characteristics. <Link href="/library">Explore the library</Link> and add any that sound like you.
              </p>
            )}
            {traits.map((slug) => {
              const c = getCharacteristic(slug);
              if (!c) return null;
              const on = !hiddenOnCard.includes(slug);
              return (
                <label key={slug} className="flex min-h-13 cursor-pointer items-center justify-between gap-4 border-b border-line">
                  <span className="flex flex-col">
                    <span className="font-medium">{c.name}</span>
                    <span className="text-[13px] text-ink-faint">{c.area}</span>
                  </span>
                  <span className="flex items-center gap-2.5 text-[13px] text-ink-faint">
                    {on ? "On card" : "Private"}
                    <input type="checkbox" checked={on} onChange={() => onToggleCard(slug)} className="size-[22px] accent-[#b3a6ff]" />
                  </span>
                </label>
              );
            })}
            <p className="mt-3 text-[13px] leading-normal text-ink-faint">
              All of these are self-described. Mindprint does not diagnose.
            </p>
          </fieldset>

          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={downloadCard} className="min-h-13 rounded-full bg-accent-fill px-6 font-semibold text-accent-ink">
              Download my share card
            </button>
            <Link href="/library" className="inline-flex min-h-13 items-center rounded-full border border-line-strong px-6 font-medium text-ink no-underline">
              Explore more
            </Link>
          </div>
          <p role="status" className="min-h-5 text-sm text-ink-quiet">{status}</p>

          <section aria-labelledby="not-alone" className="flex flex-col gap-4 rounded-[20px] border border-line bg-surface-solid p-6">
            <h2 id="not-alone" className="font-display text-3xl font-light">You’re not alone</h2>
            {traits.some((t) => PREVALENCE[t]) ? (
              <ul className="flex flex-col gap-3">
                {traits
                  .filter((t) => PREVALENCE[t])
                  .map((t) => {
                    const p = PREVALENCE[t];
                    return (
                      <li key={t} className="flex flex-col gap-0.5 text-[16px] leading-relaxed">
                        <span>
                          <strong className="font-semibold text-lavender">{p.figure}</strong> {p.detail}
                        </span>
                        <a href={p.url} target="_blank" rel="noreferrer" className="text-[13px] text-ink-faint">
                          Research estimate: {p.source}
                        </a>
                      </li>
                    );
                  })}
              </ul>
            ) : (
              <p className="text-[16px] leading-relaxed text-ink-quiet">
                Every way of thinking you described is shared by many others. As Mindprint grows, you’ll see how many
                members share yours.
              </p>
            )}
          </section>

          <section id="find-people" aria-labelledby="find-people-heading" className="wash flex scroll-mt-24 flex-col gap-4 rounded-[20px] p-6">
            <div className="flex flex-col gap-2">
              <h2 id="find-people-heading" className="font-display text-3xl font-light">Find your Mind Twin</h2>
              <p className="text-[16px] leading-relaxed text-ink-quiet">
                Want a friend whose mind works like yours? Mindprint can introduce you to people who share your quirks
                and interests, by pseudonym only. Nobody can contact you unless you both say yes. Always free.
              </p>
            </div>
            <WaitlistForm list="find_my_people" button="Count me in" traits={traits} />
          </section>

          <div className="flex flex-col gap-2 rounded-[20px] border border-line p-5 text-sm leading-relaxed text-ink-quiet">
            <p>
              <strong className="text-ink">Saved on this device only.</strong> Saving to an account, so you can open it
              anywhere, is coming soon.
            </p>
            <p>
              Want to go deeper? The full Mindprint report is coming. <Link href="/report">Join the report waitlist</Link>
            </p>
            <p>
              <button type="button" onClick={onDelete} className="underline">Delete my Mindprint from this device</button>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, lh: number) {
  const words = text.split(" ");
  let line = "";
  let yy = y;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > max && line) {
      ctx.fillText(line, x, yy);
      line = w;
      yy += lh;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, yy);
}
