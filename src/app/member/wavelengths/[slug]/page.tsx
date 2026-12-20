import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PersonPrint } from "@/components/member/PersonPrint";
import { PostActions } from "@/components/member/PostActions";
import { PostComposer } from "@/components/member/PostComposer";
import { REPLY_WISHES, WAVELENGTHS } from "@/lib/member/sample";

export function generateStaticParams() {
  return WAVELENGTHS.map((w) => ({ slug: w.slug }));
}

export async function generateMetadata({ params }: PageProps<"/member/wavelengths/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  return { title: WAVELENGTHS.find((w) => w.slug === slug)?.name ?? "Wavelength" };
}

export default async function WavelengthPage({ params }: PageProps<"/member/wavelengths/[slug]">) {
  const { slug } = await params;
  const w = WAVELENGTHS.find((x) => x.slug === slug);
  if (!w) notFound();
  return (
    <div className="flex max-w-[760px] flex-col gap-5 py-6 md:py-10">
      <div className="flex flex-col gap-2 border-b border-line pb-5">
        <span className="flex justify-between text-sm text-ink-faint">
          <Link href="/member/wavelengths" className="text-ink-faint">‹ Wavelengths</Link>
          <span>{w.host}</span>
        </span>
        <h1 className="font-display text-4xl font-light">{w.name}</h1>
        <p className="text-ink-quiet">{w.about} {w.rule}</p>
        {!w.joined && (
          <button type="button" className="mt-2 self-start min-h-11 rounded-full border border-line-strong px-5 text-ink">Join this Wavelength</button>
        )}
      </div>
      <Suspense>
        <PostComposer wavelength={w.name} />
      </Suspense>
      {w.posts.map((p) => (
        <article key={p.id} className="flex flex-col gap-3 rounded-3xl border border-line bg-surface p-5 md:p-6">
          <span className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2.5">
              <PersonPrint name={p.who} size={34} />
              <span className="font-medium">{p.who}</span>
              <span className="text-sm text-ink-faint">· {p.when}</span>
            </span>
            <span className="rounded-full border border-lavender px-2.5 py-0.5 text-xs">
              {REPLY_WISHES.find((r) => r.value === p.wish)?.label}
            </span>
          </span>
          <p className="text-[17px] leading-relaxed">{p.text}</p>
          {p.replies.length > 0 && (
            <ul className="flex flex-col gap-2 border-l-2 border-line pl-4">
              {p.replies.map((r, i) => (
                <li key={i} className="text-ink-quiet">
                  <span className="font-medium text-ink">{r.who}</span> {r.text}
                </li>
              ))}
            </ul>
          )}
          <PostActions who={p.who} wish={p.wish} />
        </article>
      ))}
      <p className="text-center text-sm text-ink-faint">That’s everything from this week.</p>
    </div>
  );
}
