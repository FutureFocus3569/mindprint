import Link from "next/link";
import { PersonPrint } from "@/components/member/PersonPrint";
import { deletePost, deleteReply, setBlock, setSpaceMembership, toggleReaction } from "@/app/actions/community";
import { COMMUNITY, wishLabel } from "@/lib/community/config";
import { when, type PostCard, type Reply, type Viewer } from "@/lib/community/data";
import { ReplyForm, ReportForm, Submit } from "./Forms";

const pill = "inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm text-ink";

/** Everything someone sees before they can take part. */
export function Gate({ v }: { v: Exclude<Viewer, { state: "member" }> }) {
  const box = "mx-auto flex max-w-[560px] flex-col items-center gap-4 py-16 text-center";
  const btn = "inline-flex min-h-12 items-center rounded-full bg-accent-fill px-6 font-medium text-accent-ink no-underline";
  if (v.state === "signed-out")
    return (
      <div className={box}>
        <h1 className="font-display text-4xl font-light">{COMMUNITY.name}</h1>
        <p className="text-ink-quiet">{COMMUNITY.tagline} Sign in to read and join the conversation. It’s for adults 18 and over.</p>
        <Link href="/signin" className={btn}>Sign in</Link>
        <Link href="/member/wavelengths" className="text-sm">Look at the preview with sample members</Link>
      </div>
    );
  if (v.state === "not-adult")
    return (
      <div className={box}>
        <h1 className="font-display text-3xl font-light">{COMMUNITY.name} is for adults</h1>
        <p className="text-ink-quiet">Everyone in the community is 18 or over. Please sign out and sign in again, ticking “I’m 18 or over”, if that’s you.</p>
      </div>
    );
  if (v.state === "suspended")
    return (
      <div className={box}>
        <h1 className="font-display text-3xl font-light">Your community access is paused</h1>
        <p className="text-ink-quiet">The team has paused your posting and reading in {COMMUNITY.name}.{v.reason ? ` Reason: ${v.reason}` : ""}</p>
        <p className="text-ink-quiet">Your Mindprint and everything else in your account still work as normal.</p>
      </div>
    );
  return (
    <div className={box}>
      <h1 className="font-display text-4xl font-light">{COMMUNITY.name} opens soon</h1>
      <p className="text-ink-quiet">{COMMUNITY.tagline} We’re getting moderation ready so it’s safe from day one. Founding members will hear first.</p>
      <Link href="/member/wavelengths" className={btn}>See what it will look like</Link>
    </div>
  );
}

export function ReactionButton({ postId, replyId, kind, on, count }: { postId: string; replyId?: string; kind: "same" | "care"; on: boolean; count: number }) {
  const label = kind === "same" ? "Same" : "Sending care";
  const done = kind === "same" ? "You said same" : "Care sent";
  const words = count === 0 ? "" : kind === "same" ? `${count} said same` : `${count} sent care`;
  return (
    <form action={toggleReaction}>
      <input type="hidden" name="post" value={postId} />
      {replyId && <input type="hidden" name="reply" value={replyId} />}
      <input type="hidden" name="kind" value={kind} />
      <button type="submit" aria-pressed={on} className={`${pill} ${on ? "border-lavender bg-lavender-soft font-medium" : "border-line-strong"}`}>
        <span aria-hidden="true">{kind === "same" ? "≈" : "♡"}</span>
        {on ? done : label}
        {words && <span className="text-ink-faint">· {words}</span>}
      </button>
    </form>
  );
}

/** Report and block, folded away so the page stays calm. Native details/summary works with keyboard and screen readers. */
export function MoreMenu({ postId, replyId, author, mine, back }: { postId: string; replyId?: string; author: string; mine: boolean; back: string }) {
  return (
    <details className="group relative">
      <summary className="flex min-h-11 cursor-pointer list-none items-center rounded-full px-3 text-sm text-ink-faint hover:text-ink [&::-webkit-details-marker]:hidden">
        <span aria-hidden="true" className="text-xl leading-none tracking-widest">···</span>
        <span className="sr-only">More options for {replyId ? "this reply" : "this post"}</span>
      </summary>
      <div className="absolute right-0 z-20 mt-1 w-[min(320px,85vw)] rounded-2xl border border-line-strong bg-surface-solid shadow-lg">
        {mine ? (
          <div className="flex flex-col p-2">
            {!replyId && <Link href={`${COMMUNITY.home}/post/${postId}/edit`} className="rounded-xl px-3 py-2.5 text-ink no-underline hover:bg-lavender-soft">Edit</Link>}
            <form action={replyId ? deleteReply : deletePost}>
              <input type="hidden" name="post" value={postId} />
              {replyId && <input type="hidden" name="reply" value={replyId} />}
              <Submit className="w-full rounded-xl px-3 py-2.5 text-left text-ink hover:bg-lavender-soft">Delete</Submit>
            </form>
          </div>
        ) : (
          <>
            <ReportForm postId={replyId ? undefined : postId} replyId={replyId} />
            <form action={setBlock} className="border-t border-line p-3">
              <input type="hidden" name="handle" value={author} />
              <input type="hidden" name="block" value="yes" />
              <input type="hidden" name="back" value={back} />
              <Submit className="min-h-11 text-sm text-ink-quiet underline">Block {author}</Submit>
              <p className="text-xs text-ink-faint">You won’t see each other’s posts or replies. They aren’t told.</p>
            </form>
          </>
        )}
      </div>
    </details>
  );
}

function StatusNote({ status }: { status: PostCard["status"] }) {
  if (status === "held")
    return <p className="rounded-2xl bg-lavender-soft px-3 py-2 text-sm">Only you and the team can see this for now. The team reads posts like this before they go up, usually within a day.</p>;
  if (status === "removed") return <p className="text-sm text-ink-faint">The team removed this because it didn’t follow the guidelines.</p>;
  return null;
}

/** A post in a list. The whole title links to the conversation. */
export function PostListItem({ p, showSpace }: { p: PostCard; showSpace: boolean }) {
  const meta = (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-faint">
      <PersonPrint name={p.author} size={26} />
      <span className="font-medium text-ink">{p.author}</span>
      {showSpace && <span>in <Link href={`${COMMUNITY.home}/s/${p.space_slug}`}>{p.space_name}</Link></span>}
      <span>· {when(p.created_at)}</span>
    </span>
  );
  return (
    <article className="flex flex-col gap-3 rounded-3xl border border-line bg-surface p-5 md:p-6">
      <div className="flex items-start justify-between gap-3">
        {meta}
        <span className="shrink-0 rounded-full border border-lavender px-2.5 py-0.5 text-xs">{wishLabel(p.wish)}</span>
      </div>
      <h3 className="text-xl font-medium leading-snug">
        <Link href={`${COMMUNITY.home}/post/${p.id}`} className="text-ink no-underline hover:underline">{p.title}</Link>
      </h3>
      {p.content_note ? (
        <p className="text-sm text-ink-quiet">Content note: {p.content_note}. Open the post to read it.</p>
      ) : (
        p.body && <p className="line-clamp-3 whitespace-pre-line leading-relaxed text-ink-quiet">{p.body}</p>
      )}
      <StatusNote status={p.status} />
      <p className="flex flex-wrap gap-x-4 text-sm text-ink-faint">
        {p.same_count > 0 && <span>{p.same_count} said same</span>}
        {p.care_count > 0 && <span>{p.care_count} sent care</span>}
        <span>{p.reply_count === 0 ? "No replies yet" : `${p.reply_count} ${p.reply_count === 1 ? "reply" : "replies"}`}</span>
      </p>
    </article>
  );
}

/** The full post at the top of its conversation. */
export function PostFull({ p, me }: { p: PostCard; me: string }) {
  const mine = p.author_id === me;
  const body = <p className="whitespace-pre-line text-[17px] leading-relaxed">{p.body}</p>;
  return (
    <article aria-labelledby="post-title" className="flex flex-col gap-4 rounded-3xl border border-line-strong bg-surface p-5 md:p-7">
      <div className="flex items-start justify-between gap-3">
        <span className="flex flex-wrap items-center gap-2 text-sm text-ink-faint">
          <PersonPrint name={p.author} size={34} />
          <span className="font-medium text-ink">{p.author}</span>
          <span>· {when(p.created_at)}{p.edited_at ? " · edited" : ""}</span>
        </span>
        <span className="flex items-center gap-1">
          <span className="rounded-full border border-lavender px-2.5 py-0.5 text-xs">{wishLabel(p.wish)}</span>
          {p.status !== "deleted" && <MoreMenu postId={p.id} author={p.author} mine={mine} back={`${COMMUNITY.home}/s/${p.space_slug}`} />}
        </span>
      </div>
      <h1 id="post-title" className="font-display text-3xl font-light leading-tight md:text-4xl">{p.title}</h1>
      <StatusNote status={p.status} />
      {p.body &&
        (p.content_note ? (
          <details className="rounded-2xl border border-line p-4">
            <summary className="min-h-11 cursor-pointer content-center">Content note: {p.content_note}. Show the post</summary>
            <div className="pt-3">{body}</div>
          </details>
        ) : (
          body
        ))}
      {p.status === "visible" && (
        <div className="flex flex-wrap gap-2">
          <ReactionButton postId={p.id} kind="same" on={p.i_said_same} count={p.same_count} />
          <ReactionButton postId={p.id} kind="care" on={p.i_sent_care} count={p.care_count} />
        </div>
      )}
    </article>
  );
}

type Node = Reply & { children: Node[] };

export function ReplyTree({ replies, post, me }: { replies: Reply[]; post: PostCard; me: string }) {
  const byId = new Map<string, Node>(replies.map((r) => [r.id, { ...r, children: [] }]));
  const roots: Node[] = [];
  for (const n of byId.values()) {
    const parent = n.parent_id ? byId.get(n.parent_id) : null;
    if (parent) parent.children.push(n);
    else if (!n.parent_id) roots.push(n);
  }
  // Hide deleted or removed replies that nobody answered.
  const keep = (n: Node): boolean => n.status === "visible" || n.status === "held" || n.children.some(keep);
  const canReply = post.status === "visible" && (post.wish !== "just-listen" || post.author_id === me);
  const render = (list: Node[]) => (
    <ul className="flex flex-col gap-3">
      {list.filter(keep).map((n) => (
        <li key={n.id} className="flex flex-col gap-2">
          <div className="flex flex-col gap-2 rounded-2xl border border-line bg-surface p-4">
            <span className="flex items-center justify-between gap-2 text-sm text-ink-faint">
              <span className="flex items-center gap-2">
                <PersonPrint name={n.author} size={24} />
                <span className="font-medium text-ink">{n.status === "deleted" ? "Deleted" : n.author}</span>
                <span>· {when(n.created_at)}</span>
                {n.author_id === post.author_id && n.status !== "deleted" && <span className="rounded-full bg-lavender-soft px-2 text-xs text-ink">Poster</span>}
              </span>
              {n.status === "visible" && <MoreMenu postId={post.id} replyId={n.id} author={n.author} mine={n.author_id === me} back={`${COMMUNITY.home}/post/${post.id}`} />}
            </span>
            {n.status === "deleted" ? (
              <p className="text-sm text-ink-faint">This reply was deleted.</p>
            ) : n.status === "removed" && n.author_id !== me ? (
              <p className="text-sm text-ink-faint">The team removed this reply.</p>
            ) : (
              <>
                <p className="whitespace-pre-line leading-relaxed">{n.body}</p>
                {n.status === "held" && <p className="text-sm text-ink-faint">Only you and the team can see this for now. The team reads replies like this before they go up.</p>}
                {n.status === "removed" && <p className="text-sm text-ink-faint">The team removed this reply. Only you can still see it.</p>}
              </>
            )}
            {n.status === "visible" && (
              <div className="flex flex-wrap items-center gap-1">
                <ReactionButton postId={post.id} replyId={n.id} kind="same" on={n.i_said_same} count={n.same_count} />
                {canReply && n.depth < 3 && <ReplyForm postId={post.id} parentId={n.id} label={`Reply to ${n.author}`} compact />}
              </div>
            )}
          </div>
          {n.children.length > 0 && <div className="border-l-2 border-line pl-3 md:pl-5">{render(n.children)}</div>}
        </li>
      ))}
    </ul>
  );
  return render(roots);
}

export function JoinButton({ spaceId, joined }: { spaceId: string; joined: boolean }) {
  return (
    <form action={setSpaceMembership}>
      <input type="hidden" name="space" value={spaceId} />
      <input type="hidden" name="join" value={joined ? "no" : "yes"} />
      <Submit className={`${pill} ${joined ? "border-line-strong" : "border-lavender bg-lavender-soft font-medium"}`}>{joined ? "Leave" : "Join"}</Submit>
    </form>
  );
}
