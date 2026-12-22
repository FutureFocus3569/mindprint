import Link from "next/link";
import { answerQuestion } from "@/app/actions/community";
import { COMMUNITY, spaceTint } from "@/lib/community/config";
import type { Question, Result } from "@/lib/community/data";
import { Submit } from "./Forms";

const H = COMMUNITY.home;

/**
 * A question card. Before you answer: one tap per answer. After: real counts for each answer,
 * then ways to talk about it and to meet people who answered like you, or differently.
 */
export function QuestionCard({ q, results, heading = "h2", onPost = false, label, compact = false }: { q: Question; results: Result[] | null; heading?: "h1" | "h2"; onPost?: boolean; label?: string; compact?: boolean }) {
  const tint = spaceTint(q.space_slug);
  const answered = q.my_choice !== null && results;
  const total = results?.reduce((n, r) => n + Number(r.people), 0) ?? q.answer_count;
  const Title = heading;
  return (
    <section aria-labelledby={`q-${q.id}`} className={`flex flex-col rounded-3xl ${compact ? "gap-3 p-4 md:p-5" : "gap-4 p-5 md:p-6"}`} style={{ background: tint.bg }}>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-semibold" style={{ color: tint.ink }}>
        <span>{label ?? (q.kind === "daily" ? "Today’s question" : "Poll")}</span>
        <Link href={`${H}/s/${q.space_slug}`} className="rounded-full bg-white px-3 py-1 no-underline" style={{ color: tint.ink }}>{q.space_name}</Link>
      </div>
      <Title id={`q-${q.id}`} className={`font-bold leading-tight tracking-tight text-ink ${compact ? "text-xl" : "text-2xl md:text-[28px]"}`}>{q.question}</Title>
      {!answered ? (
        <>
          <div className={compact ? "flex flex-wrap gap-2" : "flex flex-col gap-2.5"}>
            {q.options.map((o, i) => (
              <form key={i} action={answerQuestion}>
                <input type="hidden" name="question" value={q.id} />
                <input type="hidden" name="choice" value={i} />
                <Submit className={compact ? "inline-flex min-h-11 items-center rounded-full border border-[rgba(0,0,0,0.12)] bg-white px-4 font-medium text-ink hover:border-[var(--lavender)]" : "flex min-h-13 w-full items-center rounded-2xl border border-[rgba(0,0,0,0.12)] bg-white px-4 text-left font-medium text-ink hover:border-[var(--lavender)]"}>{o}</Submit>
              </form>
            ))}
          </div>
          <p className="text-sm text-ink-quiet">Answer to see how everyone else answered{compact ? "." : ". Only your username is ever shown."}</p>
        </>
      ) : (
        <>
          <ul className="flex flex-col gap-3" aria-label="How people answered">
            {results.map((r) => {
              const pct = total ? Math.round((Number(r.people) / total) * 100) : 0;
              return (
                <li key={r.choice} className="flex flex-col gap-1.5">
                  <span className="flex justify-between gap-3 text-[15px]">
                    <span className={r.mine ? "font-bold" : "font-medium"}>{r.label}{r.mine ? " · you" : ""}</span>
                    <span className="text-ink-quiet">{r.people} {Number(r.people) === 1 ? "person" : "people"} <span className="sr-only">, {pct} percent</span></span>
                  </span>
                  <span aria-hidden="true" className="h-2.5 rounded-full bg-white">
                    <span className="block h-2.5 rounded-full" style={{ width: `${Math.max(pct, 2)}%`, background: r.mine ? "var(--lavender)" : "#9aa3b2" }} />
                  </span>
                </li>
              );
            })}
          </ul>
          <p className="text-sm text-ink-quiet">
            {total} {total === 1 ? "person has" : "people have"} answered so far.{total < 50 ? " Every count is real, even while it’s small." : ""}
          </p>
          {compact ? (
            <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm font-semibold">
              <Link href={`${H}/post/${q.post_id}`}>Talk about it{q.reply_count ? ` (${q.reply_count})` : ""}</Link>
              <Link href={`${H}/q/${q.id}/people`}>People like you</Link>
              <Link href={`${H}/q/${q.id}/people?side=other`}>The other side</Link>
            </p>
          ) : (
          <div className="flex flex-col gap-2">
            {!onPost && (
              <Link href={`${H}/post/${q.post_id}`} className="flex min-h-12 items-center justify-center rounded-2xl bg-accent-fill px-4 font-semibold text-accent-ink no-underline">
                Talk about it{q.reply_count ? ` · ${q.reply_count} ${q.reply_count === 1 ? "reply" : "replies"}` : ""}
              </Link>
            )}
            <div className="grid grid-cols-2 gap-2">
              <Link href={`${H}/q/${q.id}/people`} className="flex min-h-12 items-center justify-center rounded-2xl border border-[rgba(0,0,0,0.12)] bg-white px-3 text-center text-sm font-semibold text-ink no-underline">People like you</Link>
              <Link href={`${H}/q/${q.id}/people?side=other`} className="flex min-h-12 items-center justify-center rounded-2xl border border-[rgba(0,0,0,0.12)] bg-white px-3 text-center text-sm font-semibold text-ink no-underline">The other side</Link>
            </div>
          </div>
          )}
          <details className="text-sm">
            <summary className="min-h-11 cursor-pointer content-center text-ink-quiet">Change my answer</summary>
            <div className="flex flex-wrap gap-2 pt-1">
              {q.options.map((o, i) => (
                <form key={i} action={answerQuestion}>
                  <input type="hidden" name="question" value={q.id} />
                  <input type="hidden" name="choice" value={i} />
                  <Submit className="inline-flex min-h-11 items-center rounded-full border border-[rgba(0,0,0,0.15)] bg-white px-4 text-ink">{o}</Submit>
                </form>
              ))}
            </div>
          </details>
        </>
      )}
    </section>
  );
}

/** A past question in a list. */
export function QuestionRow({ q }: { q: Question }) {
  const tint = spaceTint(q.space_slug);
  return (
    <Link href={q.my_choice === null ? `${H}/q/${q.id}` : `${H}/post/${q.post_id}`} className="flex flex-col gap-1.5 rounded-2xl border border-line bg-white p-4 text-ink no-underline hover:border-[var(--line-strong)]">
      <span className="self-start rounded-full px-2.5 py-0.5 text-xs font-semibold" style={{ background: tint.bg, color: tint.ink }}>{q.space_name}</span>
      <span className="font-semibold">{q.question}</span>
      <span className="text-sm text-ink-faint">
        {q.answer_count} answered · {q.reply_count} {q.reply_count === 1 ? "reply" : "replies"}{q.my_choice === null ? " · you haven’t answered" : ""}
      </span>
    </Link>
  );
}
