import type { Metadata } from "next";
import Link from "next/link";
import { CommunityShell } from "@/components/community/Shell";
import { SuggestQuestionForm } from "@/components/community/Forms";
import { allSpaces } from "@/lib/community/data";
import { COMMUNITY } from "@/lib/community/config";

export const metadata: Metadata = { title: "Suggest a question" };

export default function SuggestPage() {
  return (
    <CommunityShell>
      {async (me, db) => {
        const spaces = (await allSpaces(db, me.id)).filter((s) => s.status === "open");
        return (
          <div className="flex max-w-[640px] flex-col gap-5 py-6">
            <Link href={COMMUNITY.home} className="text-sm text-ink-faint">‹ Today</Link>
            <h1 className="text-3xl font-bold tracking-tight">Suggest a question</h1>
            <p className="text-ink-quiet">
              The best questions are about something lots of people do but rarely talk about, with answers anyone can pick. For example “Do you rehearse phone calls before you make them?”
            </p>
            <SuggestQuestionForm spaces={spaces.map((s) => ({ id: s.id, name: s.name }))} />
          </div>
        );
      }}
    </CommunityShell>
  );
}
