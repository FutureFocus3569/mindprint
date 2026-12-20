import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LetterComposer } from "@/components/member/LetterComposer";
import { PersonPrint } from "@/components/member/PersonPrint";
import { TWINS } from "@/lib/member/sample";

export function generateStaticParams() {
  return TWINS.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: PageProps<"/member/twins/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  return { title: TWINS.find((t) => t.slug === slug)?.name ?? "Mind Twin" };
}

export default async function TwinPage({ params }: PageProps<"/member/twins/[slug]">) {
  const { slug } = await params;
  const t = TWINS.find((x) => x.slug === slug);
  if (!t) notFound();
  return (
    <div className="flex max-w-[720px] flex-col gap-5 py-6 md:py-10">
      <Link href="/member/twins" className="text-sm text-ink-faint">‹ Mind Twins</Link>
      <div className="flex items-center gap-4">
        <PersonPrint name={t.name} size={64} />
        <div className="flex flex-col">
          <h1 className="font-display text-3xl font-light">{t.name}</h1>
          <span className="text-sm text-ink-faint">{t.pace}</span>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {t.shared.map((s) => (
          <span key={s} className="rounded-full border border-lavender bg-lavender-soft px-3.5 py-1.5 text-sm">{s}</span>
        ))}
      </div>
      {t.letters.map((l, i) => (
        <article key={i} className={`flex flex-col gap-2 rounded-3xl border p-5 md:p-6 ${l.from === "me" ? "ml-6 border-line bg-lavender-soft" : "border-line bg-surface"}`}>
          <span className="text-xs font-medium uppercase tracking-[0.08em] text-iris">
            {l.from === "me" ? "You" : `From ${t.name}`} · {l.when}
          </span>
          <p className="text-[17px] leading-relaxed">{l.text}</p>
        </article>
      ))}
      <LetterComposer to={t.name} />
      <p className="text-center text-sm text-ink-faint">No “seen”, no typing dots. You can pause or end this kindly at any time.</p>
      <div className="flex flex-wrap justify-center gap-3 text-sm">
        <button type="button" className="min-h-11 rounded-full border border-line-strong px-4 text-ink">Pause letters</button>
        <button type="button" className="min-h-11 rounded-full border border-line-strong px-4 text-ink">Block or report</button>
      </div>
    </div>
  );
}
