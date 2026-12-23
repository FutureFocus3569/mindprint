import type { Metadata } from "next";
import Link from "next/link";
import { CommunityShell } from "@/components/community/Shell";
import { JoinButton } from "@/components/community/Parts";
import { allSpaces } from "@/lib/community/data";
import { COMMUNITY, spaceTint } from "@/lib/community/config";

export const metadata: Metadata = { title: `All ${COMMUNITY.spaces}` };

export default function SpacesPage({ searchParams }: PageProps<"/member/community/spaces">) {
  return (
    <CommunityShell>
      {async (me, db) => {
        const { welcome } = await searchParams;
        const spaces = await allSpaces(db, me.id);
        return (
          <div className="flex max-w-[820px] flex-col gap-6 py-6 md:py-10">
            {welcome && (
              <p role="status" className="rounded-3xl border border-lavender bg-lavender-soft p-5">
                Welcome, {me.handle}. Join any {COMMUNITY.spaces} that sound like you. Their posts will show on your {COMMUNITY.name} page.
              </p>
            )}
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h1 className="text-3xl font-bold tracking-tight">Spaces</h1>
              <Link href={`${COMMUNITY.home}/new-space`} className="inline-flex min-h-11 items-center rounded-full border border-line-strong px-5 text-ink no-underline">Start a {COMMUNITY.space}</Link>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2">
              {spaces.map((s) => (
                <li key={s.id} className="flex flex-col gap-2 rounded-3xl border border-line p-5" style={{ background: spaceTint(s.slug).bg }}>
                  <h2 className="text-lg font-bold">
                    <Link href={`${COMMUNITY.home}/s/${s.slug}`} className="no-underline hover:underline" style={{ color: spaceTint(s.slug).ink }}>{s.name}</Link>
                  </h2>
                  <p className="flex-1 text-ink-quiet">{s.about}</p>
                  {s.status === "hidden" && <p className="text-sm text-ink-faint">Hidden by the team</p>}
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-ink-quiet">{s.hosted_by_team ? "Hosted by the team" : "Started by a member"}</span>
                    <JoinButton spaceId={s.id} joined={s.joined} />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        );
      }}
    </CommunityShell>
  );
}
