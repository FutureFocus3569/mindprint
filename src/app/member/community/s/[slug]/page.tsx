import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CommunityShell } from "@/components/community/Shell";
import { JoinButton, PostListItem } from "@/components/community/Parts";
import { PostComposer } from "@/components/community/Forms";
import { feed, spaceBySlug, type Sort } from "@/lib/community/data";
import { COMMUNITY } from "@/lib/community/config";

/** Signed-in pages: render per request rather than streaming a static shell. */
export const instant = false;

export const metadata: Metadata = { title: COMMUNITY.name };

export default function SpacePage({ params, searchParams }: PageProps<"/member/community/s/[slug]">) {
  return (
    <CommunityShell>
      {async (me, db) => {
        const [{ slug }, sp] = await Promise.all([params, searchParams]);
        const space = await spaceBySlug(db, slug);
        if (!space) notFound();
        const sort: Sort = sp.sort === "active" ? "active" : "new";
        const [posts, membership] = await Promise.all([
          feed(db, { spaceIds: [space.id], sort, limit: 50, before: typeof sp.before === "string" ? sp.before : undefined }),
          db.from("space_members").select("space_id").eq("space_id", space.id).eq("user_id", me.id).maybeSingle(),
        ]);
        const joined = Boolean(membership.data);
        const last = posts.at(-1);
        const tab = (on: boolean) => `inline-flex min-h-11 items-center rounded-full px-4 text-sm no-underline ${on ? "bg-lavender-soft font-medium text-ink" : "text-ink-quiet"}`;
        return (
          <div className="flex max-w-[760px] flex-col gap-5 py-6 md:py-10">
            <div className="flex flex-col gap-2 border-b border-line pb-5">
              <span className="flex justify-between gap-3 text-sm text-ink-faint">
                <Link href={`${COMMUNITY.home}/spaces`} className="text-ink-faint">‹ All {COMMUNITY.spaces}</Link>
                <span>{space.hosted_by_team ? "Hosted by the team" : "Started by a member"}</span>
              </span>
              <h1 className="font-display text-4xl font-light">{space.name}</h1>
              <p className="text-ink-quiet">{space.about}</p>
              {space.rule && <p className="text-sm"><span className="font-medium">House rule:</span> {space.rule}</p>}
              <div className="mt-1"><JoinButton spaceId={space.id} joined={joined} /></div>
            </div>
            {space.status === "open" && <PostComposer spaceId={space.id} spaceName={space.name} />}
            <nav aria-label="Order" className="flex gap-1">
              <Link href={`?sort=new`} aria-current={sort === "new" ? "true" : undefined} className={tab(sort === "new")}>Newest</Link>
              <Link href={`?sort=active`} aria-current={sort === "active" ? "true" : undefined} className={tab(sort === "active")}>Latest replies</Link>
            </nav>
            {posts.length === 0 ? (
              <p className="rounded-3xl border border-line bg-surface p-6 text-ink-quiet">Nothing here yet. Your post could be the one that makes someone feel less alone.</p>
            ) : (
              <ul className="flex flex-col gap-4">
                {posts.map((p) => <li key={p.id}><PostListItem p={p} showSpace={false} /></li>)}
              </ul>
            )}
            {posts.length === 50 && last && (
              <Link href={`?sort=${sort}&before=${encodeURIComponent(sort === "active" ? last.last_activity_at : last.created_at)}`} className="self-center">Older posts</Link>
            )}
          </div>
        );
      }}
    </CommunityShell>
  );
}
