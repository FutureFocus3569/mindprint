import type { Metadata } from "next";
import Link from "next/link";
import { CommunityShell } from "@/components/community/Shell";
import { PostListItem } from "@/components/community/Parts";
import { allSpaces, dailyQuestions, feed, questionResults, type Sort } from "@/lib/community/data";
import { QuestionCard, QuestionRow } from "@/components/community/Question";
import { COMMUNITY, TAGS } from "@/lib/community/config";
import { InstallApp } from "@/components/community/InstallApp";

export const metadata: Metadata = { title: COMMUNITY.name };

export default function CommunityHome({ searchParams }: PageProps<"/member/community">) {
  return (
    <CommunityShell>
      {async (me, db) => {
        const sp = await searchParams;
        const sort: Sort = sp.sort === "active" ? "active" : "new";
        const view = sp.view === "all" ? "all" : "mine";
        const tag = TAGS.find((t) => t.value === sp.tag)?.value;
        const [spaces, questions] = await Promise.all([allSpaces(db, me.id), dailyQuestions(db)]);
        const joined = spaces.filter((s) => s.joined);
        const [posts, results] = await Promise.all([
          feed(db, { sort, tag, spaceIds: view === "mine" ? joined.map((s) => s.id) : undefined }),
          questions[0] && questions[0].my_choice !== null ? questionResults(db, questions[0].id) : Promise.resolve(null),
        ]);
        const today = questions[0];
        const nzDay = (iso: string) => new Date(iso).toLocaleDateString("en-NZ", { timeZone: "Pacific/Auckland" });
        const isToday = today && nzDay(today.created_at) === nzDay(new Date().toISOString());
        const tab = (on: boolean) =>
          `inline-flex min-h-11 items-center rounded-full px-4 text-sm no-underline ${on ? "bg-lavender-soft font-medium text-ink" : "text-ink-quiet"}`;
        const href = (s: string, v: string, t: string | undefined = tag) => `${COMMUNITY.home}?view=${v}&sort=${s}${t ? `&tag=${t}` : ""}`;
        const chip = (on: boolean) => `inline-flex min-h-9 items-center rounded-full border px-3 text-sm no-underline ${on ? "border-lavender bg-lavender-soft font-medium text-ink" : "border-line text-ink-quiet"}`;
        return (
          <div className="flex flex-col gap-8 py-6 lg:flex-row lg:gap-10">
            <div className="flex min-w-0 flex-1 flex-col gap-8">
            <h1 className="sr-only">Today in {COMMUNITY.name}</h1>
            {today ? (
              <QuestionCard q={today} results={results} label={isToday ? "Today’s question" : "Latest question"} />
            ) : (
              <p className="rounded-3xl bg-lavender-soft p-6">The first daily question is on its way. Have a good one? <Link href={`${COMMUNITY.home}/suggest`}>Suggest it</Link>.</p>
            )}
            {questions.length > 1 && (
              <section aria-labelledby="earlier-heading" className="flex flex-col gap-3">
                <h2 id="earlier-heading" className="font-semibold">Earlier questions</h2>
                <ul className="grid gap-2 sm:grid-cols-2">
                  {questions.slice(1, 7).map((q) => <li key={q.id}><QuestionRow q={q} /></li>)}
                </ul>
              </section>
            )}
            <Link href={`${COMMUNITY.home}/suggest`} className="flex min-h-12 items-center justify-center rounded-2xl border border-dashed border-line-strong font-semibold text-iris no-underline">
              Suggest tomorrow’s question
            </Link>
            <section aria-labelledby="feed-heading" className="flex min-w-0 flex-col gap-4">
              <h2 id="feed-heading" className="text-xl font-bold tracking-tight">From your {COMMUNITY.spaces}</h2>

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
              <nav aria-label="Filter by tag" className="-mt-1 flex flex-wrap gap-1.5">
                <Link href={href(sort, view, "")} aria-current={!tag ? "true" : undefined} className={chip(!tag)}>All</Link>
                {TAGS.map((t) => (
                  <Link key={t.value} href={href(sort, view, t.value)} aria-current={tag === t.value ? "true" : undefined} className={chip(tag === t.value)}>{t.label}</Link>
                ))}
              </nav>

              {posts.length === 0 ? (
                <div className="flex flex-col items-start gap-3 rounded-3xl border border-line bg-surface p-6">
                  <p className="text-lg">{tag ? "No posts with that tag yet." : joined.length === 0 ? `Join a ${COMMUNITY.space} or two and their posts will show up here.` : "It’s quiet here so far. Be the first to share something."}</p>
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
            </div>

            <aside className="flex flex-col gap-5 lg:w-[300px] lg:shrink-0">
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
                Posting as <Link href={`${COMMUNITY.home}/u/${me.handle}`} className="font-medium">{me.handle}</Link> · <Link href={`${COMMUNITY.home}/saved`}>Saved</Link> · <Link href={`${COMMUNITY.home}/settings`}>Profile, blocks and guidelines</Link>
              </p>
              <InstallApp />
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
