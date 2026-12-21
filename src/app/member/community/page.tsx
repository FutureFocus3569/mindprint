import type { Metadata } from "next";
import Link from "next/link";
import { CommunityShell } from "@/components/community/Shell";
import { PostListItem } from "@/components/community/Parts";
import { Submit } from "@/components/community/Forms";
import { allSpaces, feed, repliesToMe, when, type Sort } from "@/lib/community/data";
import { COMMUNITY } from "@/lib/community/config";
import { markRepliesSeen } from "@/app/actions/community";

export const metadata: Metadata = { title: COMMUNITY.name };

export default function CommunityHome({ searchParams }: PageProps<"/member/community">) {
  return (
    <CommunityShell>
      {async (me, db) => {
        const sp = await searchParams;
        const sort: Sort = sp.sort === "active" ? "active" : "new";
        const view = sp.view === "all" ? "all" : "mine";
        const spaces = await allSpaces(db, me.id);
        const joined = spaces.filter((s) => s.joined);
        const [posts, replies] = await Promise.all([
          feed(db, { sort, spaceIds: view === "mine" ? joined.map((s) => s.id) : undefined }),
          repliesToMe(db, me.id, me.repliesSeenAt),
        ]);
        const tab = (on: boolean) =>
          `inline-flex min-h-11 items-center rounded-full px-4 text-sm no-underline ${on ? "bg-lavender-soft font-medium text-ink" : "text-ink-quiet"}`;
        const href = (s: string, v: string) => `${COMMUNITY.home}?view=${v}&sort=${s}`;
        return (
          <div className="flex flex-col gap-8 py-6 md:flex-row md:gap-12 md:py-10">
            <section aria-labelledby="feed-heading" className="flex min-w-0 flex-1 flex-col gap-4">
              <div className="flex flex-col gap-1">
                <h1 id="feed-heading" className="font-display text-4xl font-light">{COMMUNITY.name}</h1>
                <p className="text-ink-quiet">{COMMUNITY.tagline}</p>
              </div>

              <nav aria-label="Which posts" className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex gap-1">
                  <Link href={href(sort, "mine")} aria-current={view === "mine" ? "page" : undefined} className={tab(view === "mine")}>My {COMMUNITY.spaces}</Link>
                  <Link href={href(sort, "all")} aria-current={view === "all" ? "page" : undefined} className={tab(view === "all")}>Everything</Link>
                </span>
                <span className="flex gap-1">
                  <Link href={href("new", view)} aria-current={sort === "new" ? "true" : undefined} className={tab(sort === "new")}>Newest</Link>
                  <Link href={href("active", view)} aria-current={sort === "active" ? "true" : undefined} className={tab(sort === "active")}>Latest replies</Link>
                </span>
              </nav>

              {posts.length === 0 ? (
                <div className="flex flex-col items-start gap-3 rounded-3xl border border-line bg-surface p-6">
                  <p className="text-lg">{joined.length === 0 ? `Join a ${COMMUNITY.space} or two and their posts will show up here.` : "It’s quiet here so far. Be the first to share something."}</p>
                  <Link href={`${COMMUNITY.home}/spaces`} className="inline-flex min-h-11 items-center rounded-full bg-accent-fill px-5 font-medium text-accent-ink no-underline">
                    Browse {COMMUNITY.spaces}
                  </Link>
                </div>
              ) : (
                <ul className="flex flex-col gap-4">
                  {posts.map((p) => (
                    <li key={p.id}><PostListItem p={p} showSpace /></li>
                  ))}
                </ul>
              )}
              {posts.length >= 30 && <p className="text-center text-sm text-ink-faint">That’s the latest 30. Open a {COMMUNITY.space} to see more.</p>}
            </section>

            <aside className="flex flex-col gap-5 md:w-[320px] md:shrink-0">
              {replies.length > 0 && (
                <section aria-labelledby="replies-heading" className="flex flex-col gap-3 rounded-3xl border border-lavender bg-surface p-5">
                  <h2 id="replies-heading" className="font-medium">New replies to you</h2>
                  <ul className="flex flex-col gap-2">
                    {replies.map((r) => (
                      <li key={r.id}>
                        <Link href={`${COMMUNITY.home}/post/${r.post_id}`} className="block text-ink no-underline hover:underline">
                          <span className="font-medium">{r.author}</span> <span className="text-ink-quiet">{r.body.slice(0, 90)}{r.body.length > 90 ? "…" : ""}</span>
                          <span className="block text-xs text-ink-faint">{when(r.created_at)}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <form action={markRepliesSeen}>
                    <Submit className="text-sm text-ink-quiet underline">Mark all as read</Submit>
                  </form>
                </section>
              )}
              <section aria-labelledby="mine-heading" className="flex flex-col gap-3 rounded-3xl border border-line bg-surface p-5">
                <h2 id="mine-heading" className="font-medium">Your {COMMUNITY.spaces}</h2>
                {joined.length === 0 ? (
                  <p className="text-sm text-ink-quiet">You haven’t joined any yet.</p>
                ) : (
                  <ul className="flex flex-col">
                    {joined.map((s) => (
                      <li key={s.id}><Link href={`${COMMUNITY.home}/s/${s.slug}`} className="flex min-h-11 items-center text-ink no-underline hover:underline">{s.name}</Link></li>
                    ))}
                  </ul>
                )}
                <div className="flex flex-wrap gap-2">
                  <Link href={`${COMMUNITY.home}/spaces`} className="inline-flex min-h-11 items-center rounded-full border border-line-strong px-4 text-sm text-ink no-underline">Browse all</Link>
                  <Link href={`${COMMUNITY.home}/new-space`} className="inline-flex min-h-11 items-center rounded-full border border-line-strong px-4 text-sm text-ink no-underline">Start a {COMMUNITY.space}</Link>
                </div>
              </section>
              <p className="text-sm text-ink-faint">
                Posting as <span className="font-medium text-ink">{me.handle}</span> · <Link href={`${COMMUNITY.home}/settings`}>Name, blocks and guidelines</Link>
              </p>
              <p className="text-sm text-ink-faint">
                In a crisis? This is a peer community. Free, confidential helplines: <a href="https://findahelpline.com" target="_blank" rel="noopener noreferrer">findahelpline.com</a>
              </p>
            </aside>
          </div>
        );
      }}
    </CommunityShell>
  );
}
