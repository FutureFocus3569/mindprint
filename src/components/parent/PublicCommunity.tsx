import Link from "next/link";
import { Avatar } from "@/components/community/Avatar";
import { COMMUNITY, HEALTH_NOTE, tagLabel, wishLabel } from "@/lib/community/config";
import type { PublicPost, PublicReply, PublicSpace } from "@/lib/community/public";
import { SITE } from "@/lib/site";

/**
 * Pages anyone can read without signing in: public spaces and their posts.
 * Nothing interactive lives here. Replying, "Same", profiles and chats all need
 * an account, so every page points to joining instead.
 */

const button = "inline-flex min-h-11 items-center justify-center rounded-md px-5 font-semibold no-underline";

export const postPath = (p: { space_slug: string; id: string }) => `/s/${p.space_slug}/${p.id}`;

/** Dates, not "3 hours ago": these pages are cached, so a relative time would drift. */
export function day(iso: string) {
  return new Date(iso).toLocaleDateString("en", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function JoinBanner({ text = "Join free to post, reply and find parents going through the same thing." }: { text?: string }) {
  return (
    <aside className="flex flex-col gap-3 rounded-lg border border-line bg-surface p-5 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-ink-quiet">{text} Other parents only ever see the username you choose.</p>
      <span className="flex shrink-0 gap-2">
        <Link href="/signin" className={`${button} bg-accent-fill text-accent-ink`}>Join free</Link>
        <Link href="/signin" className={`${button} border border-line-strong text-ink`}>Sign in</Link>
      </span>
    </aside>
  );
}

export function PublicPostItem({ p, showSpace = true }: { p: PublicPost; showSpace?: boolean }) {
  const tag = tagLabel(p.tag);
  return (
    <article className="relative flex flex-col gap-2 rounded-lg border border-line bg-surface p-5 hover:border-line-strong">
      <p className="flex flex-wrap items-center gap-x-2 text-sm text-ink-faint">
        <span className="font-medium text-ink">{p.author}</span>
        {showSpace && <span>in <Link href={`/s/${p.space_slug}`} className="relative z-10">{p.space_name}</Link></span>}
        <span>· <time dateTime={p.created_at}>{day(p.created_at)}</time></span>
      </p>
      {tag && <span className="self-start rounded-md bg-lavender-soft px-2 py-0.5 text-sm">{tag}</span>}
      <h2 className="text-xl font-semibold leading-snug">
        <Link href={postPath(p)} className="text-ink no-underline after:absolute after:inset-0 hover:underline">{p.title}</Link>
      </h2>
      {p.body && <p className="line-clamp-3 text-ink-quiet">{p.body}</p>}
      <p className="text-sm text-ink-faint">{plural(Number(p.reply_count), "reply", "replies")} · Same {Number(p.same_count)}</p>
    </article>
  );
}

export function PublicSpaceList({ spaces }: { spaces: PublicSpace[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {spaces.map((s) => (
        <li key={s.slug} className="relative flex flex-col gap-1 rounded-lg border border-line bg-surface p-4 hover:border-line-strong">
          <Link href={`/s/${s.slug}`} className="font-semibold text-ink no-underline after:absolute after:inset-0 hover:underline">{s.name}</Link>
          <span className="text-sm text-ink-quiet">{s.about}</span>
          <span className="text-sm text-ink-faint">{plural(Number(s.post_count), "post")}</span>
        </li>
      ))}
    </ul>
  );
}

export function PublicIndex({ spaces, posts }: { spaces: PublicSpace[]; posts: PublicPost[] }) {
  return (
    <main className="mx-auto flex max-w-[860px] flex-col gap-8 px-5 pb-20 pt-4 sm:px-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Read what parents are saying</h1>
        <p className="text-ink-quiet">Posts from {SITE.name}’s open {COMMUNITY.spaces}. Some {COMMUNITY.spaces} are for members only, so their posts don’t show here.</p>
      </header>
      {spaces.length === 0 ? (
        <p className="rounded-lg border border-line bg-surface p-5 text-ink-quiet">Nothing to read here yet.</p>
      ) : (
        <>
          <section aria-labelledby="spaces" className="flex flex-col gap-3">
            <h2 id="spaces" className="text-xl font-semibold">Open {COMMUNITY.spaces}</h2>
            <PublicSpaceList spaces={spaces} />
          </section>
          <section aria-labelledby="latest" className="flex flex-col gap-3">
            <h2 id="latest" className="text-xl font-semibold">Latest posts</h2>
            {posts.length === 0 ? <p className="text-ink-quiet">No posts yet.</p> : (
              <ul className="flex flex-col gap-3">{posts.map((p) => <li key={p.id}><PublicPostItem p={p} /></li>)}</ul>
            )}
          </section>
        </>
      )}
      <JoinBanner />
    </main>
  );
}

export function PublicSpacePage({ space, posts, older }: { space: PublicSpace; posts: PublicPost[]; older: string | null }) {
  return (
    <main className="mx-auto flex max-w-[860px] flex-col gap-6 px-5 pb-20 pt-4 sm:px-8">
      <header className="flex flex-col gap-2 rounded-lg border border-line bg-surface p-5">
        <Link href="/s" className="text-sm text-ink-quiet">‹ All open {COMMUNITY.spaces}</Link>
        <h1 className="text-3xl font-bold tracking-tight">{space.name}</h1>
        <p>{space.about}</p>
        {space.rule && <p className="text-sm"><span className="font-medium">House rule:</span> {space.rule}</p>}
      </header>
      <p className="text-sm text-ink-quiet"><span className="font-semibold text-ink">{HEALTH_NOTE.short}</span> {HEALTH_NOTE.urgent}</p>
      {posts.length === 0 ? <p className="rounded-lg border border-line bg-surface p-5 text-ink-quiet">No posts yet.</p> : (
        <ul className="flex flex-col gap-3">{posts.map((p) => <li key={p.id}><PublicPostItem p={p} showSpace={false} /></li>)}</ul>
      )}
      {older && <Link href={`/s/${space.slug}?before=${encodeURIComponent(older)}`} className="self-center">Older posts</Link>}
      <JoinBanner text={`Join free to post in ${space.name}.`} />
    </main>
  );
}

function ReplyTree({ replies, parent }: { replies: PublicReply[]; parent: string | null }) {
  const ids = new Set(replies.map((r) => r.id));
  // A reply whose parent was removed moves up to the top level.
  const here = replies.filter((r) => (parent === null ? !r.parent_id || !ids.has(r.parent_id) : r.parent_id === parent));
  if (here.length === 0) return null;
  return (
    <ul className={`flex flex-col gap-3 ${parent ? "ml-3 border-l border-line pl-4 sm:ml-5" : ""}`}>
      {here.map((r) => (
        <li key={r.id} className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5 rounded-lg border border-line bg-surface p-4">
            <p className="flex flex-wrap items-center gap-2 text-sm text-ink-faint">
              <Avatar name={r.author} size={28} />
              <span className="font-medium text-ink">{r.author}</span>
              <span>· <time dateTime={r.created_at}>{day(r.created_at)}</time></span>
              {r.helped && <span className="rounded-md bg-lavender-soft px-2 py-0.5 text-xs text-ink">This helped</span>}
            </p>
            <p className="whitespace-pre-wrap">{r.body}</p>
          </div>
          <ReplyTree replies={replies} parent={r.id} />
        </li>
      ))}
    </ul>
  );
}

export function PublicPostPage({ post, replies }: { post: PublicPost; replies: PublicReply[] }) {
  const tag = tagLabel(post.tag);
  const url = `${SITE.url}${postPath(post)}`;
  // Google's discussion forum markup, so the post and its answers can show in search.
  const ld = {
    "@context": "https://schema.org",
    "@type": "DiscussionForumPosting",
    "@id": url,
    url,
    headline: post.title,
    text: post.body || post.title,
    datePublished: post.created_at,
    ...(post.edited_at ? { dateModified: post.edited_at } : {}),
    author: { "@type": "Person", name: post.author },
    isPartOf: { "@type": "WebPage", name: post.space_name, url: `${SITE.url}/s/${post.space_slug}` },
    interactionStatistic: [
      { "@type": "InteractionCounter", interactionType: "https://schema.org/CommentAction", userInteractionCount: Number(post.reply_count) },
      { "@type": "InteractionCounter", interactionType: "https://schema.org/LikeAction", userInteractionCount: Number(post.same_count) },
    ],
    comment: replies.map((r) => ({
      "@type": "Comment",
      "@id": `${url}#${r.id}`,
      text: r.body,
      datePublished: r.created_at,
      author: { "@type": "Person", name: r.author },
      ...(r.parent_id ? { parentItem: { "@id": `${url}#${r.parent_id}` } } : {}),
    })),
  };
  return (
    <main className="mx-auto flex max-w-[860px] flex-col gap-6 px-5 pb-20 pt-4 sm:px-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <Link href={`/s/${post.space_slug}`} className="text-sm text-ink-quiet">‹ {post.space_name}</Link>
      <article className="flex flex-col gap-3 rounded-lg border border-line bg-surface p-5 sm:p-6">
        <p className="flex flex-wrap items-center gap-2 text-sm text-ink-faint">
          <Avatar name={post.author} size={32} />
          <span className="font-medium text-ink">{post.author}</span>
          <span>· <time dateTime={post.created_at}>{day(post.created_at)}</time>{post.edited_at ? " · edited" : ""}</span>
        </p>
        <span className="flex flex-wrap gap-2">
          {tag && <span className="rounded-md bg-lavender-soft px-2 py-0.5 text-sm">{tag}</span>}
          <span className="rounded-md border border-lavender px-2 py-0.5 text-sm">{wishLabel(post.wish)}</span>
        </span>
        <h1 className="text-2xl font-bold leading-snug sm:text-3xl">{post.title}</h1>
        {post.body && <p className="whitespace-pre-wrap text-[17px] leading-relaxed">{post.body}</p>}
        <p className="text-sm text-ink-faint">Same {Number(post.same_count)} · {plural(Number(post.reply_count), "reply", "replies")}</p>
      </article>
      <p className="text-sm text-ink-quiet"><span className="font-semibold text-ink">{HEALTH_NOTE.short}</span> {HEALTH_NOTE.urgent}</p>
      <JoinBanner text="Join free to reply or say this is happening to you too." />
      <section aria-labelledby="replies" className="flex flex-col gap-3">
        <h2 id="replies" className="text-xl font-semibold">{replies.length === 0 ? "No replies yet" : plural(replies.length, "reply", "replies")}</h2>
        <ReplyTree replies={replies} parent={null} />
      </section>
    </main>
  );
}
