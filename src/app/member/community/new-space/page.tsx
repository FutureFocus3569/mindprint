import type { Metadata } from "next";
import Link from "next/link";
import { CommunityShell } from "@/components/community/Shell";
import { NewSpaceForm } from "@/components/community/Forms";
import { allSpaces } from "@/lib/community/data";
import { COMMUNITY } from "@/lib/community/config";

export const metadata: Metadata = { title: `Start a ${COMMUNITY.space}` };

export default function NewSpacePage() {
  return (
    <CommunityShell>
      {async (me, db) => {
        const spaces = await allSpaces(db, me.id);
        return (
          <div className="flex max-w-[640px] flex-col gap-5 py-6 md:py-10">
            <Link href={`${COMMUNITY.home}/spaces`} className="text-sm text-ink-faint">‹ All {COMMUNITY.spaces}</Link>
            <h1 className="font-display text-4xl font-light">Start a {COMMUNITY.space}</h1>
            <details className="rounded-3xl border border-line bg-surface p-5">
              <summary className="min-h-11 cursor-pointer content-center">First, check it isn’t here already ({spaces.length} {COMMUNITY.spaces})</summary>
              <ul className="mt-3 flex flex-col gap-1">
                {spaces.map((s) => (
                  <li key={s.id}><Link href={`${COMMUNITY.home}/s/${s.slug}`}>{s.name}</Link> <span className="text-sm text-ink-faint">· {s.about}</span></li>
                ))}
              </ul>
            </details>
            <p className="text-ink-quiet">It opens straight away and you’ll be its first member. The team keeps an eye on new {COMMUNITY.spaces} and may merge ones that overlap.</p>
            <NewSpaceForm />
          </div>
        );
      }}
    </CommunityShell>
  );
}
