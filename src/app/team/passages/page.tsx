import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { DIMENSIONS, QUESTIONS } from "@/lib/mindprint/questions";
import { reviewItems, SIDE_LABEL, type ReviewItem } from "@/lib/deep-report/content";
import { passageReviews, teamMember, type Review } from "@/lib/deep-report/team";
import { approvePassage, editPassage, resetPassage, unapprovePassage } from "@/app/actions/passages";

export const metadata: Metadata = { title: "Deep Report wording" };

export default function PassagesPage() {
  return (
    <Suspense fallback={<p className="py-10 text-ink-quiet">Loading…</p>}>
      <Passages />
    </Suspense>
  );
}

async function Passages() {
  if (!(await teamMember())) {
    return (
      <div className="flex flex-col gap-3 py-16 text-center">
        <h1 className="font-display text-3xl font-light">This page is for the Mindprint team</h1>
        <p className="text-ink-quiet">Sign in with a team account to read the Deep Report wording.</p>
        <Link href="/signin" className="text-sm">Sign in</Link>
      </div>
    );
  }
  const reviews = await passageReviews();
  const items = reviewItems();
  const done = items.filter((i) => reviews.get(i.key)?.approved).length;
  const firstOpen = DIMENSIONS.find((d) => items.some((i) => i.areaId === d.id && !reviews.get(i.key)?.approved))?.id;

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-3">
        <h1 className="font-display text-3xl font-light md:text-4xl">Deep Report wording</h1>
        <p className="max-w-[640px] text-ink-quiet">
          Every report is built only from this wording, plus the buyer’s own words. Read each piece once. Tap <strong>Looks good</strong>, or
          <strong> Edit</strong> to change it. Reports can only go out once everything is approved.
        </p>
        <div className="flex items-center gap-3" aria-label={`${done} of ${items.length} approved`}>
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-line" aria-hidden="true">
            <div className="h-full rounded-full bg-accent-fill" style={{ width: `${(done / items.length) * 100}%` }} />
          </div>
          <span className="text-sm text-ink-quiet">{done} of {items.length} approved</span>
        </div>
      </section>

      {DIMENSIONS.map((d) => {
        const list = items.filter((i) => i.areaId === d.id);
        const areaDone = list.filter((i) => reviews.get(i.key)?.approved).length;
        return (
          <details key={d.id} open={d.id === firstOpen} className="rounded-3xl border border-line bg-surface">
            <summary className="flex min-h-14 cursor-pointer items-center justify-between gap-4 px-5 text-[17px]">
              <span>{d.name}</span>
              <span className="text-sm text-ink-faint">{areaDone === list.length ? "✓ All approved" : `${areaDone} of ${list.length}`}</span>
            </summary>
            <div className="flex flex-col gap-4 border-t border-line p-5">
              {list.map((item) => (
                <ItemCard key={item.key} item={item} review={reviews.get(item.key)} />
              ))}
            </div>
          </details>
        );
      })}
    </div>
  );
}

function shown(item: ReviewItem, review?: Review) {
  const c = (review?.content ?? {}) as Record<string, unknown>;
  if (item.kind === "passage") return { ...item.original, ...c } as typeof item.original;
  const o = item.original;
  return {
    ...o,
    ...c,
    glance: { ...o.glance, ...((c.glance as object) ?? {}) },
    familiar: { ...(o.familiar ?? {}), ...((c.familiar as object) ?? {}) },
  } as typeof o;
}

function ItemCard({ item, review }: { item: ReviewItem; review?: Review }) {
  const approved = !!review?.approved;
  const edited = !!review?.content;
  const btn = "inline-flex min-h-11 items-center rounded-full px-5 text-[15px]";
  const fields =
    item.kind === "passage"
      ? (() => {
          const p = shown(item, review) as ReviewItem["original"] & { experience: string; tryThis: string; tellOthers: string };
          return [
            { name: "experience", label: "What it’s like", value: p.experience },
            { name: "tryThis", label: "Something to try", value: p.tryThis },
            { name: "tellOthers", label: "For their “How my mind works” guide", value: p.tellOthers },
          ];
        })()
      : (() => {
          const a = shown(item, review) as Extract<ReviewItem, { kind: "area" }>["original"];
          return [
            { name: "intro", label: "Area introduction", value: a.intro },
            { name: "glance.left", label: "At a glance: mostly left", value: a.glance.left },
            { name: "glance.middle", label: "At a glance: in between", value: a.glance.middle },
            { name: "glance.right", label: "At a glance: mostly right", value: a.glance.right },
            { name: "familiar.left", label: "Sound familiar? (left)", value: a.familiar?.left ?? "" },
            { name: "familiar.right", label: "Sound familiar? (right)", value: a.familiar?.right ?? "" },
          ].filter((f) => f.value);
        })();
  const q = item.kind === "passage" ? QUESTIONS.find((x) => x.id === item.questionId) : null;

  return (
    <article id={item.key} className={`flex flex-col gap-3 rounded-2xl border p-4 ${approved ? "border-line" : "border-line-strong"}`}>
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-[15px] font-medium">
          {q ? `${q.prompt.replace("…", "")}: ${SIDE_LABEL[(item as Extract<ReviewItem, { kind: "passage" }>).side]}` : "Introduction and at-a-glance lines"}
        </h3>
        <span className={`text-sm ${approved ? "text-iris" : "text-ink-faint"}`}>
          {approved ? (edited ? "✓ Approved with your edits" : "✓ Looks good") : "Not read yet"}
        </span>
      </header>
      {q && <p className="text-sm text-ink-faint">Scale: “{q.left}” ↔ “{q.right}”</p>}
      <dl className="flex flex-col gap-2">
        {fields.map((f) => (
          <div key={f.name}>
            <dt className="text-xs uppercase tracking-[0.08em] text-ink-faint">{f.label}</dt>
            <dd className="text-[16px] leading-relaxed">{f.value}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-wrap gap-2">
        {approved ? (
          <form action={unapprovePassage}>
            <input type="hidden" name="key" value={item.key} />
            <button className={`${btn} border border-line-strong text-ink`}>Mark as not read</button>
          </form>
        ) : (
          <form action={approvePassage}>
            <input type="hidden" name="key" value={item.key} />
            <button className={`${btn} bg-accent-fill font-medium text-accent-ink`}>Looks good</button>
          </form>
        )}
        {edited && (
          <form action={resetPassage}>
            <input type="hidden" name="key" value={item.key} />
            <button className={`${btn} border border-line-strong text-ink`}>Undo my edits</button>
          </form>
        )}
      </div>
      <details>
        <summary className="cursor-pointer text-sm text-iris">Edit</summary>
        <form action={editPassage} className="mt-3 flex flex-col gap-3">
          <input type="hidden" name="key" value={item.key} />
          {fields.map((f) => (
            <label key={f.name} className="flex flex-col gap-1 text-sm text-ink-quiet">
              {f.label}
              <textarea name={f.name} defaultValue={f.value} rows={3} className="rounded-2xl border border-line-strong bg-page p-3 text-[16px] text-ink" />
            </label>
          ))}
          <button className={`${btn} self-start bg-ink font-medium text-page`}>Save and approve</button>
        </form>
      </details>
    </article>
  );
}
