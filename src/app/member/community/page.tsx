import { Fragment } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { CommunityShell } from "@/components/community/Shell";
import { JoinButton, PostListItem } from "@/components/community/Parts";
import { CreatePostBar } from "@/components/community/Forms";
import { allSpaces, dailyQuestions, feed, questionResults, spaceStats, type Sort } from "@/lib/community/data";
import { QuestionCard } from "@/components/community/Question";
import { COMMUNITY, TAGS, spaceTint } from "@/lib/community/config";
import { AdSlot } from "@/components/audience/AdSlot";
import { InstallApp } from "@/components/community/InstallApp";

export const metadata: Metadata = { title: COMMUNITY.name };

const H = COMMUNITY.home;
const SORTS: { value: Sort; label: string }[] = [
  { value: "hot", label: "Hot" },
  { value: "new", label: "New" },
  { value: "top", label: "Top this week" },
];

/**
 * The community's front page, like Reddit's: create a post, then one feed of posts
 * (your spaces, or every space) sorted Hot, New or Top, and the side shows the
 * busiest spaces to join.
 */
export default function CommunityHome({ searchParams }: PageProps<"/member/community">) {
  return (
    <CommunityShell>
      {async (me, db) => {
        const sp = await searchParams;
        const sort: Sort = SORTS.find((s) => s.value === sp.sort)?.value ?? "hot";
        const tag = TAGS.find((t) => t.value === sp.tag)?.value;
        const [spaces, questions, stats] = await Promise.all([allSpaces(db, me.id), COMMUNITY.dailyQuestions ? dailyQuestions(db, 1) : Promise.resolve([]), spaceStats(db)]);
        const open = spaces.filter((s) => s.status === "open");
        const joined = open.filter((s) => s.joined);
        // New members see everything until they join a space.
        const view = sp.view === "all" || (sp.view !== "mine" && joined.length === 0) ? "all" : "mine";
        const today = questions[0];
        const [posts, results, aboutMe] = await Promise.all([
          feed(db, { sort, tag, spaceIds: view === "mine" ? joined.map((s) => s.id) : undefined }),
          today && today.my_choice !== null ? questionResults(db, today.id) : Promise.resolve(null),
          db.from("member_audience").select("user_id").eq("user_id", me.id).maybeSingle(),
        ]);
        const nzDay = (iso: string) => new Date(iso).toLocaleDateString("en-NZ", { timeZone: "Pacific/Auckland" });
        const isToday = today && nzDay(today.created_at) === nzDay(new Date().toISOString());
        // The daily question already sits at the top, so it isn't repeated in the feed.
        const list = today ? posts.filter((p) => p.id !== today.post_id) : posts;
        const popular = [...open]
          .sort((a, b) => (stats.get(b.id)?.week ?? 0) - (stats.get(a.id)?.week ?? 0) || (stats.get(b.id)?.members ?? 0) - (stats.get(a.id)?.members ?? 0))
          .slice(0, 5);

        const href = (o: { sort?: Sort; view?: string; tag?: string | null }) => {
          const q = new URLSearchParams();
          q.set("view", o.view ?? view);
          q.set("sort", o.sort ?? sort);
          const t = o.tag === undefined ? tag : o.tag;
          if (t) q.set("tag", t);
          return `${H}?${q}`;
        };
        const tab = (on: boolean) =>
          `inline-flex min-h-11 items-center border-b-2 text-[15px] no-underline ${on ? "border-ink font-bold text-ink" : "border-transparent text-ink-quiet hover:text-ink"}`;
        const chip = (on: boolean) =>
          `inline-flex min-h-9 shrink-0 items-center rounded-full border px-3 text-sm no-underline ${on ? "border-lavender bg-lavender-soft font-medium text-ink" : "border-line bg-white text-ink-quiet"}`;
        const members = (n: number) => `${n} ${n === 1 ? "member" : "members"}`;

        return (
          <div className="flex flex-col gap-8 py-6 lg:flex-row lg:gap-10">
            <div className="flex min-w-0 flex-1 flex-col gap-4">
              <h1 className="sr-only">Home</h1>
              <CreatePostBar spaces={open.map((s) => ({ slug: s.slug, name: s.name }))} home={H} />

              <nav aria-label="Which posts and in what order" className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex gap-4">
                  <Link href={href({ view: "mine" })} aria-current={view === "mine" ? "page" : undefined} className={tab(view === "mine")}>Your spaces</Link>
                  <Link href={href({ view: "all" })} aria-current={view === "all" ? "page" : undefined} className={tab(view === "all")}>Everything</Link>
                </span>
                <span className="flex gap-1">
                  {SORTS.map((s) => (
                    <Link key={s.value} href={href({ sort: s.value })} aria-current={sort === s.value ? "true" : undefined} className={`inline-flex min-h-11 items-center rounded-full px-3 text-sm no-underline ${sort === s.value ? "font-semibold text-iris underline decoration-2 underline-offset-8" : "text-ink-quiet"}`}>
                      {s.label}
                    </Link>
                  ))}
                </span>
              </nav>
              <nav aria-label="Filter by tag" className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
                <Link href={href({ tag: null })} aria-current={!tag ? "true" : undefined} className={chip(!tag)}>All</Link>
                {TAGS.map((t) => (
                  <Link key={t.value} href={href({ tag: t.value })} aria-current={tag === t.value ? "true" : undefined} className={chip(tag === t.value)}>{t.label}</Link>
                ))}
              </nav>

              {today && !tag && (
                <QuestionCard q={today} results={results} compact label={isToday ? "Pinned · Today’s question" : "Pinned · Latest question"} />
              )}

              {list.length === 0 ? (
                <div className="flex flex-col items-start gap-3 rounded-3xl border border-line bg-surface p-6">
                  <p className="text-lg">
                    {tag
                      ? "No posts with that tag yet."
                      : sort === "top"
                        ? "Nothing yet this week. Try New."
                        : view === "mine" && joined.length === 0
                          ? `Join a ${COMMUNITY.space} or two and their posts will show up here.`
                          : "No posts yet."}
                  </p>
                  <Link href={`${H}/spaces`} className="inline-flex min-h-11 items-center rounded-full bg-accent-fill px-5 font-medium text-accent-ink no-underline">
                    Browse {COMMUNITY.spaces}
                  </Link>
                </div>
              ) : (
                <ul className="flex flex-col gap-2">
                  {list.map((p, i) => (
                    <Fragment key={p.id}>
                      <li><PostListItem p={p} showSpace /></li>
                      {/* One ad at most, after the third post. None on short or filtered feeds. */}
                      {i === 2 && !tag && <li className="empty:hidden"><AdSlot db={db} /></li>}
                    </Fragment>
                  ))}
                </ul>
              )}
              {posts.length >= 30 && <p className="text-center text-sm text-ink-faint">That’s the top 30. Open a {COMMUNITY.space} to see more.</p>}
            </div>

            <aside className="flex flex-col gap-5 lg:w-[300px] lg:shrink-0">
              <section aria-labelledby="popular-heading" className="flex flex-col gap-3 rounded-3xl border border-line bg-surface p-5">
                <h2 id="popular-heading" className="font-semibold">Popular {COMMUNITY.spaces}</h2>
                <ol className="flex flex-col gap-3">
                  {popular.map((s, i) => {
                    const st = stats.get(s.id);
                    const tint = spaceTint(s.slug);
                    return (
                      <li key={s.id} className="flex items-center gap-3">
                        <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full border border-line text-sm font-bold" style={{ background: tint.bg, color: tint.ink }}>{i + 1}</span>
                        <span className="flex min-w-0 flex-1 flex-col">
                          <Link href={`${H}/s/${s.slug}`} className="truncate font-medium text-ink no-underline hover:underline">{s.name}</Link>
                          <span className="text-xs text-ink-faint">{members(st?.members ?? 0)}{st?.week ? ` · ${st.week} ${st.week === 1 ? "post" : "posts"} this week` : ""}</span>
                        </span>
                        {!s.joined && <JoinButton spaceId={s.id} joined={false} />}
                      </li>
                    );
                  })}
                </ol>
                <div className="flex flex-wrap gap-2">
                  <Link href={`${H}/spaces`} className="inline-flex min-h-11 items-center rounded-full border border-line-strong px-4 text-sm text-ink no-underline">See all</Link>
                  <Link href={`${H}/new-space`} className="inline-flex min-h-11 items-center rounded-full border border-line-strong px-4 text-sm text-ink no-underline">Start a {COMMUNITY.space}</Link>
                </div>
              </section>

              {joined.length > 0 && (
                <section aria-labelledby="mine-heading" className="flex flex-col gap-1 rounded-3xl border border-line bg-surface p-5">
                  <h2 id="mine-heading" className="mb-1 font-semibold">Your {COMMUNITY.spaces}</h2>
                  <ul className="flex flex-col">
                    {joined.map((s) => (
                      <li key={s.id}><Link href={`${H}/s/${s.slug}`} className="flex min-h-11 items-center text-ink no-underline hover:underline">{s.name}</Link></li>
                    ))}
                  </ul>
                </section>
              )}

              {COMMUNITY.dailyQuestions && (
                <Link href={`${H}/suggest`} className="text-sm font-semibold text-iris">
                  Suggest a daily question
                </Link>
              )}
              <InstallApp />
              {!aboutMe.data && !aboutMe.error && (
                <p className="text-sm text-ink-quiet">
                  Help keep this free: <Link href={`${H}/settings#about-you`}>tell us a little about you</Link>. It’s optional, and only ever counted in big groups.
                </p>
              )}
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
