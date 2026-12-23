import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CommunityShell } from "@/components/community/Shell";
import { Audience, HealthNote, JoinButton, PostListItem } from "@/components/community/Parts";
import { ModeratorForm, PostComposer, Submit } from "@/components/community/Forms";
import { setSpacePublic } from "@/app/actions/community";
import { feed, readableByAnyone, spaceBySlug, type Sort } from "@/lib/community/data";
import { COMMUNITY, spaceTint } from "@/lib/community/config";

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
        const [posts, membership, mods] = await Promise.all([
          feed(db, { spaceIds: [space.id], sort, limit: 50, before: typeof sp.before === "string" ? sp.before : undefined }),
          db.from("space_members").select("space_id").eq("space_id", space.id).eq("user_id", me.id).maybeSingle(),
          db.from("space_moderators").select("member:community_members!space_moderators_user_id_fkey(handle)").eq("space_id", space.id),
        ]);
        const modNames = ((mods.data ?? []) as unknown as { member: { handle: string } | null }[]).flatMap((m) => (m.member ? [m.member.handle] : []));
        const isHost = space.created_by === me.id || me.team;
        const joined = Boolean(membership.data);
        const open = readableByAnyone(space);
        const last = posts.at(-1);
        const tab = (on: boolean) => `inline-flex min-h-11 items-center rounded-full px-4 text-sm no-underline ${on ? "bg-lavender-soft font-medium text-ink" : "text-ink-quiet"}`;
        return (
          <div className="flex max-w-[760px] flex-col gap-5 py-6 md:py-10">
            <div className="flex flex-col gap-2 rounded-3xl border border-line p-5 md:p-6" style={{ background: spaceTint(space.slug).bg }}>
              <span className="flex justify-between gap-3 text-sm text-ink-quiet">
                <Link href={`${COMMUNITY.home}/spaces`} className="text-ink-quiet">‹ All {COMMUNITY.spaces}</Link>
                <span>{space.hosted_by_team ? "Hosted by the team" : "Started by a member"}</span>
              </span>
              <h1 className="text-3xl font-bold tracking-tight" style={{ color: spaceTint(space.slug).ink }}>{space.name}</h1>
              <p className="text-ink">{space.about}</p>
              {space.rule && <p className="text-sm"><span className="font-medium">House rule:</span> {space.rule}</p>}
              <Audience open={open} what="space" link={`/s/${space.slug}`} />
              <div className="mt-1"><JoinButton spaceId={space.id} joined={joined} /></div>
              {isHost && (
                <details className="rounded-2xl bg-white/70 p-4">
                  <summary className="min-h-11 cursor-pointer content-center text-sm">Who can read this space</summary>
                  <form action={setSpacePublic} className="flex flex-col items-start gap-3 pt-3 text-sm">
                    <input type="hidden" name="space" value={space.id} />
                    <input type="hidden" name="public" value={open ? "no" : "yes"} />
                    {open ? (
                      <p>It’s public: anyone can read its posts and replies, and they can show up in Google. Making it members-only hides them from everyone who isn’t signed in.</p>
                    ) : (
                      <p>It’s members-only. If you make it public, only posts written from then on can be read by anyone. Posts already here stay members-only. Posts with a content note always stay members-only.</p>
                    )}
                    <Submit className="min-h-11 rounded-md border border-line-strong px-4 font-medium">{open ? "Make it members-only" : "Make it public"}</Submit>
                  </form>
                </details>
              )}
              {(modNames.length > 0 || isHost) && (
                <details className="mt-2 rounded-2xl bg-white/70 p-4">
                  <summary className="min-h-11 cursor-pointer content-center text-sm">
                    Looked after by {space.hosted_by_team ? "the team" : "its host"}
                    {modNames.length > 0 ? ` and ${modNames.length} ${modNames.length === 1 ? "moderator" : "moderators"}` : ""}
                  </summary>
                  <div className="flex flex-col gap-4 pt-3">
                    {modNames.length > 0 && <p className="text-sm">Moderators: {modNames.join(", ")}</p>}
                    <p className="text-xs text-ink-faint">Moderators can remove posts and replies that break the guidelines, and pin posts. The team sees everything they do.</p>
                    {isHost && <ModeratorForm spaceId={space.id} />}
                  </div>
                </details>
              )}
            </div>
            <HealthNote />
            {space.status === "open" && <div id="write" className="scroll-mt-24"><PostComposer spaceId={space.id} spaceName={space.name} startOpen={sp.compose === "1"} isPublic={open} /></div>}
            <nav aria-label="Order" className="flex gap-1">
              <Link href={`?sort=new`} aria-current={sort === "new" ? "true" : undefined} className={tab(sort === "new")}>Newest</Link>
              <Link href={`?sort=active`} aria-current={sort === "active" ? "true" : undefined} className={tab(sort === "active")}>Latest replies</Link>
            </nav>
            {posts.length === 0 ? (
              <p className="rounded-3xl border border-line bg-surface p-6 text-ink-quiet">No posts yet.</p>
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
