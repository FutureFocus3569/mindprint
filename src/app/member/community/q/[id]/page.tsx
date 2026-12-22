import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CommunityShell } from "@/components/community/Shell";
import { QuestionCard } from "@/components/community/Question";
import { questionById, questionResults } from "@/lib/community/data";
import { COMMUNITY } from "@/lib/community/config";

/** Signed-in pages: render per request rather than streaming a static shell. */
export const instant = false;

export const metadata: Metadata = { title: "Question" };

export default function QuestionPage({ params }: PageProps<"/member/community/q/[id]">) {
  return (
    <CommunityShell>
      {async (_me, db) => {
        const { id } = await params;
        const q = await questionById(db, id);
        if (!q) notFound();
        const results = q.my_choice !== null ? await questionResults(db, q.id) : null;
        return (
          <div className="flex max-w-[680px] flex-col gap-5 py-6">
            <Link href={COMMUNITY.home} className="text-sm text-ink-faint">‹ Today</Link>
            <QuestionCard q={q} results={results} heading="h1" label={q.kind === "daily" ? "Daily question" : "Poll"} />
          </div>
        );
      }}
    </CommunityShell>
  );
}
