import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { EvidenceTag } from "@/components/EvidenceTag";
import { ImageryActivity } from "@/components/ImageryActivity";
import { CHARACTERISTICS, getCharacteristic } from "@/lib/characteristics";

export function generateStaticParams() {
  return CHARACTERISTICS.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/library/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const c = getCharacteristic(slug);
  return c ? { title: c.name, description: c.summary } : {};
}

export default async function CharacteristicPage({ params }: PageProps<"/library/[slug]">) {
  const { slug } = await params;
  const c = getCharacteristic(slug);
  if (!c) notFound();

  const related = (c.related ?? []).map(getCharacteristic).filter((r) => r !== undefined);

  return (
    <main className="mx-auto flex max-w-[1240px] flex-wrap items-start gap-14 px-6 pb-24 pt-4 sm:px-8">
      <article className="flex min-w-0 flex-[999_1_600px] flex-col gap-12">
        <div className="flex flex-col gap-4">
          <span className="text-sm text-ink-faint"><Link href="/library">Library</Link> / {c.area}</span>
          <h1 className="font-display text-5xl font-light leading-none tracking-tight sm:text-[68px]">{c.name}</h1>
          <div className="flex flex-wrap gap-2.5">
            <EvidenceTag status={c.evidence} suffix={c.evidence === "clinical" ? "" : ", not a diagnosis"} />
            <span className="inline-flex items-center rounded-full border border-line-strong px-3 py-1 text-[13px] text-ink-quiet">
              Evidence-linked · not expert-reviewed
            </span>
          </div>
          {c.contentNote && (
            <p className="rounded-2xl bg-lavender-soft px-4 py-3 text-[15px] text-ink-quiet">{c.contentNote}</p>
          )}
          <p className="max-w-[680px] font-display text-2xl leading-snug text-ink">{c.summary}</p>
        </div>

        {!c.published && (
          <section className="flex flex-col gap-3 rounded-3xl border border-line bg-surface p-8">
            <h2 className="text-xl font-semibold">This page is being written</h2>
            <p className="text-ink-quiet">
              We publish a page only once its evidence is gathered and checked. Meanwhile, you can still add this to your
              Mindprint if it sounds like you.
            </p>
            <Link href={`/mindprint?add=${c.slug}`} className="self-start">Add {c.name.toLowerCase()} to my Mindprint</Link>
          </section>
        )}

        {c.experiences && (
          <section aria-labelledby="like" className="flex flex-col gap-4">
            <h2 id="like" className="text-[22px] font-semibold">What it can be like</h2>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
              {c.experiences.map((e) => (
                <blockquote key={e} className="rounded-[18px] border border-line bg-surface-solid p-5 leading-relaxed">
                  &ldquo;{e}&rdquo;
                </blockquote>
              ))}
            </div>
            <p className="text-[13px] text-ink-faint">
              Illustrative descriptions written by the Mindprint team, based on published accounts. Real stories from members
              will appear here with their permission.
            </p>
          </section>
        )}

        {c.activity === "imagery" && <ImageryActivity slug={c.slug} />}

        {related.length > 0 && (
          <section aria-labelledby="rel" className="flex flex-col gap-3.5">
            <h2 id="rel" className="text-[22px] font-semibold">Related ways of thinking</h2>
            <div className="flex flex-wrap gap-2.5">
              {related.map((r) => (
                <Link key={r.slug} href={`/library/${r.slug}`} className="rounded-full border border-line-strong px-4 py-2.5 text-ink no-underline hover:border-lavender">
                  {r.name}
                </Link>
              ))}
            </div>
          </section>
        )}
      </article>

      <aside aria-labelledby="ev" className="flex min-w-0 flex-[1_1_320px] flex-col gap-1 rounded-3xl border border-line bg-surface-solid p-7">
        <h2 id="ev" className="mb-1.5 text-lg font-semibold">Evidence</h2>
        {c.sources?.length ? (
          <>
            <p className="mb-1.5 text-sm leading-normal text-ink-quiet">Every statement on this page links to the research behind it.</p>
            {c.sources.map((s, i) => (
              <div key={s.title} className={`flex flex-col gap-1.5 py-3.5 ${i < c.sources!.length - 1 ? "border-b border-line" : ""}`}>
                <a href={s.doi ? `https://doi.org/${s.doi}` : undefined} className="text-[15px] font-medium leading-snug">{s.title}</a>
                <span className="text-[13px] text-ink-faint">{s.authors} · {s.journal} · {s.year}</span>
                <span className="flex flex-wrap gap-1.5">
                  {s.checks.map((k) => (
                    <span key={k} className="rounded-full bg-[#e6f3ec] px-2 py-0.5 text-xs text-[#2f6b4f]">{k}</span>
                  ))}
                </span>
              </div>
            ))}
          </>
        ) : (
          <p className="text-sm text-ink-quiet">Sources are being gathered for this page.</p>
        )}
        <p className="mt-2.5 text-[13px] leading-normal text-ink-faint">
          Written by the Mindprint team from the research linked above. It hasn’t been checked by an independent expert,
          so if you spot something wrong, please{" "}
          <a href={`mailto:hello@example.com?subject=Correction: ${encodeURIComponent(c.name)}`}>suggest a correction</a>.
        </p>
        <p className="mt-3.5 border-t border-line pt-3.5 text-[13px] leading-normal text-ink-faint">
          Mindprint does not diagnose. If something here worries you, talk to a GP or a psychologist.
        </p>
      </aside>
    </main>
  );
}
