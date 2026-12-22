import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CommunityShell } from "@/components/community/Shell";
import { PersonPrint } from "@/components/member/PersonPrint";
import { Flair, profileHref } from "@/components/community/Parts";
import { peopleFor, questionById } from "@/lib/community/data";
import { COMMUNITY } from "@/lib/community/config";

/** Signed-in pages: render per request rather than streaming a static shell. */
export const instant = false;

export const metadata: Metadata = { title: "Find your people" };

export default function PeoplePage({ params, searchParams }: PageProps<"/member/community/q/[id]/people">) {
  return (
    <CommunityShell>
      {async (_me, db) => {
        const [{ id }, sp] = await Promise.all([params, searchParams]);
        const q = await questionById(db, id);
        if (!q) notFound();
        const same = sp.side !== "other";
        const base = `${COMMUNITY.home}/q/${q.id}/people`;
        if (q.my_choice === null)
          return (
            <div className="flex max-w-[680px] flex-col gap-4 py-6">
              <h1 className="text-2xl font-bold">Answer first</h1>
              <p className="text-ink-quiet">Answer “{q.question}” and you’ll meet the people who answered like you, and the people who didn’t.</p>
              <Link href={`${COMMUNITY.home}/q/${q.id}`} className="self-start">Answer the question</Link>
            </div>
          );
        const people = (await peopleFor(db, q.id, same)) ?? [];
        const mine = q.options[q.my_choice];
        const tab = (on: boolean) => `flex min-h-11 items-center justify-center rounded-xl text-sm font-semibold no-underline ${on ? "bg-white text-ink shadow-sm" : "text-ink-quiet"}`;
        return (
          <div className="flex max-w-[680px] flex-col gap-5 py-6">
            <Link href={`${COMMUNITY.home}/post/${q.post_id}`} className="text-sm text-ink-faint">‹ {q.question}</Link>
            <h1 className="text-2xl font-bold tracking-tight">Find your people</h1>
            <nav aria-label="Who to show" className="grid grid-cols-2 gap-1 rounded-2xl bg-[#f3ece4] p-1">
              <Link href={base} aria-current={same ? "page" : undefined} className={tab(same)}>Answered like you</Link>
              <Link href={`${base}?side=other`} aria-current={!same ? "page" : undefined} className={tab(!same)}>The other side</Link>
            </nav>
            <p className="text-ink-quiet">
              {same
                ? `${people.length === 30 ? "Lots of" : people.length} ${people.length === 1 ? "person" : "people"} said “${mine}” like you. The ones you overlap with most are first.`
                : "People who answered differently. Often the best conversations start here."}
            </p>
            {people.length === 0 ? (
              <p className="rounded-3xl border border-line bg-white p-6 text-ink-quiet">
                {same ? "Nobody else has given that answer yet. Check back later." : "Everyone so far answered the same way as you. Check back later."}
              </p>
            ) : (
              <ul className="flex flex-col gap-3">
                {people.map((p) => (
                  <li key={p.handle} className="flex items-start gap-3 rounded-2xl border border-line bg-white p-4">
                    <PersonPrint name={p.handle} answers={p.avatar_answers} size={44} />
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <Link href={profileHref(p.handle)} className="font-semibold text-ink no-underline hover:underline">{p.handle}</Link>
                      <span className="text-sm text-ink-faint">
                        {same ? "" : `Said “${p.their_answer}”. `}
                        {p.compared > 1 ? `Answered like you on ${p.matched} of ${p.compared} questions.` : "This is the first question you’ve both answered."}
                      </span>
                      <Flair slugs={p.flair} />
                    </div>
                    {p.chat_requests !== "nobody" && (
                      <Link href={`${profileHref(p.handle)}?hi=1#say-hi`} className="inline-flex min-h-11 shrink-0 items-center rounded-full border border-[var(--lavender)] px-4 text-sm font-semibold text-iris no-underline">
                        Say hi
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            )}
            <p className="text-sm text-ink-faint">“Say hi” sends one short hello. Nothing else reaches them unless they accept.</p>
          </div>
        );
      }}
    </CommunityShell>
  );
}
