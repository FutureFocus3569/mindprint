import Link from "next/link";
import { Avatar } from "@/components/community/Avatar";
import { Brand } from "@/components/community/Brand";
import { ComfortButton } from "@/components/ComfortPanel";
import {
  deletePost,
  spaceModSetStatus,
  deleteReply,
  setBlock,
  setPinned,
  setSpaceMembership,
  toggleHelped,
  toggleReaction,
  toggleSaved,
} from "@/app/actions/community";
import { BADGES, COMMUNITY, HEALTH_NOTE, tagLabel, wishLabel } from "@/lib/community/config";
import { getCharacteristic } from "@/lib/characteristics";
import { when, type PostCard, type Reply, type Viewer } from "@/lib/community/data";
import { ReplyForm, ReportForm, Submit } from "./Forms";
import { Icon } from "./Icons";

const pill = "inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm text-ink";
const iconBtn = "inline-flex size-11 items-center justify-center rounded-full text-ink-quiet hover:bg-lavender-soft hover:text-ink";

export const profileHref = (handle: string) => `${COMMUNITY.home}/u/${encodeURIComponent(handle)}`;

/** Everything someone sees before they can take part. */
export function Gate({ v }: { v: Exclude<Viewer, { state: "member" | "needs-handle" }> }) {
  const box = "mx-auto flex max-w-[560px] flex-col items-center gap-4 py-16 text-center";
  const btn = "inline-flex min-h-12 items-center rounded-full bg-accent-fill px-6 font-medium text-accent-ink no-underline";
  if (v.state === "signed-out")
    return (
      <div className={box}>
        <h1 className="font-display text-4xl font-light">{COMMUNITY.name}</h1>
        <p className="text-ink-quiet">{COMMUNITY.tagline} Sign in to read and join the conversation. It’s for adults 18 and over, and you only ever appear under a name you choose.</p>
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
        <p className="text-ink-quiet">If you think this is a mistake, please contact the team.</p>
      </div>
    );
  return (
    <div className={box}>
      <h1 className="font-display text-4xl font-light">{COMMUNITY.name} opens soon</h1>
      <p className="text-ink-quiet">{COMMUNITY.tagline} We’re getting moderation ready so it’s safe from day one. Founding members will hear first.</p>
      {COMMUNITY.mindprintBits && <Link href="/member/wavelengths" className={btn}>See what it will look like</Link>}
    </div>
  );
}

/** The app bar at the top of every community page: search, chats, notifications, your profile. */
export function CommunityBar({ unread }: { unread: { notices: boolean; chats: boolean } }) {
  const dot = <span className="absolute right-2 top-2 size-2.5 rounded-full bg-[var(--lavender)] ring-2 ring-white" />;
  return (
    <div className="sticky top-0 z-30 -mx-5 flex items-center gap-1 border-b border-line bg-[color-mix(in_srgb,var(--page)_92%,transparent)] px-5 py-2 backdrop-blur sm:-mx-8 sm:gap-2 sm:px-8 md:mx-0 md:rounded-b-2xl md:px-0">
      <Link href={COMMUNITY.home} className="mr-auto text-lg font-bold tracking-tight text-ink no-underline md:invisible"><Brand /></Link>
      <form action={`${COMMUNITY.home}/search`} role="search" className="hidden sm:block">
        <label htmlFor="overlap-search" className="sr-only">Search {COMMUNITY.name}</label>
        <span className="flex min-h-11 items-center gap-2 rounded-full border border-line-strong bg-white px-3">
          <Icon name="search" size={18} className="text-ink-faint" />
          <input id="overlap-search" name="q" type="search" placeholder="Search posts" className="w-44 bg-transparent text-sm text-ink outline-none placeholder:text-ink-faint lg:w-64" />
        </span>
      </form>
      <Link href={`${COMMUNITY.home}/search`} className={`${iconBtn} sm:hidden`} aria-label="Search"><Icon name="search" /></Link>
      <Link href={`${COMMUNITY.home}/notifications`} className={`${iconBtn} relative`} aria-label={unread.notices ? "Notifications, something new" : "Notifications"}>
        <Icon name="bell" />{unread.notices && dot}
      </Link>
      <ComfortButton />
    </div>
  );
}

export function Badge({ id, size = "md" }: { id: string; size?: "sm" | "md" }) {
  const b = BADGES[id];
  if (!b) return null;
  return (
    <span title={b.about} className={`inline-flex items-center gap-1.5 rounded-full border border-line-strong bg-surface ${size === "sm" ? "px-2 py-0.5 text-xs" : "px-3 py-1 text-sm"}`}>
      <span aria-hidden="true" className="size-2 rounded-full bg-[var(--lavender)]" />
      {b.name}
    </span>
  );
}

export function Flair({ slugs }: { slugs: string[] }) {
  if (!slugs?.length) return null;
  return (
    <span className="flex flex-wrap gap-1">
      {slugs.map((s) => {
        const c = getCharacteristic(s);
        return c ? <span key={s} className="rounded-full bg-lavender-soft px-2 py-0.5 text-xs text-ink">{c.name}</span> : null;
      })}
    </span>
  );
}

function Tag({ tag }: { tag: string | null }) {
  const label = tagLabel(tag);
  return label ? <span className="rounded-md bg-lavender-soft px-2 py-0.5 text-xs font-medium text-ink">{label}</span> : null;
}

function Author({ name, print, size = 26 }: { name: string; print: Record<string, number> | null; size?: number }) {
  return (
    <Link href={profileHref(name)} className="relative z-10 flex items-center gap-2 text-ink no-underline hover:underline">
      <Avatar name={name} answers={print} size={size} />
      <span className="font-medium">{name}</span>
    </Link>
  );
}

export function ReactionButton({ postId, replyId, kind, on, count }: { postId: string; replyId?: string; kind: "same" | "care"; on: boolean; count: number }) {
  const label = kind === "same" ? "Same" : "Care";
  const sr = kind === "same" ? `${count} said same${on ? ", including you" : ""}` : `${count} sent care${on ? ", including you" : ""}`;
  return (
    <form action={toggleReaction}>
      <input type="hidden" name="post" value={postId} />
      {replyId && <input type="hidden" name="reply" value={replyId} />}
      <input type="hidden" name="kind" value={kind} />
      <button type="submit" aria-pressed={on} className={`${pill} ${on ? "border-lavender bg-lavender-soft font-medium" : "border-line-strong"}`}>
        <Icon name={kind} size={18} className={on ? "text-[var(--lavender)]" : ""} />
        {label}
        {count > 0 && <span aria-hidden="true" className="font-semibold tabular-nums">{count}</span>}
        <span className="sr-only">. {sr}</span>
      </button>
    </form>
  );
}

function SaveButton({ postId, saved }: { postId: string; saved: boolean }) {
  return (
    <form action={toggleSaved}>
      <input type="hidden" name="post" value={postId} />
      <button type="submit" aria-pressed={saved} className={iconBtn} aria-label={saved ? "Saved. Remove from saved" : "Save for later"} title={saved ? "Saved" : "Save"}>
        <Icon name={saved ? "bookmarkFilled" : "bookmark"} className={saved ? "text-[var(--lavender)]" : ""} />
      </button>
    </form>
  );
}

/** Report and block, folded away so the page stays calm. Native details/summary works with keyboard and screen readers. */
export function MoreMenu({
  postId,
  replyId,
  author,
  mine,
  back,
  canPin,
  pinned,
  canModerate,
}: { postId: string; replyId?: string; author: string; mine: boolean; back: string; canPin?: boolean; pinned?: boolean; canModerate?: boolean }) {
  const row = "flex w-full min-h-11 items-center rounded-xl px-3 text-left text-ink no-underline hover:bg-lavender-soft";
  return (
    <details className="relative">
      <summary className={`${iconBtn} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
        <Icon name="more" />
        <span className="sr-only">More options for {replyId ? "this reply" : "this post"}</span>
      </summary>
      <div className="absolute right-0 z-20 mt-1 w-[min(320px,85vw)] rounded-2xl border border-line-strong bg-surface-solid p-1 shadow-xl">
        {canPin && !replyId && (
          <form action={setPinned}>
            <input type="hidden" name="post" value={postId} />
            <input type="hidden" name="pinned" value={pinned ? "no" : "yes"} />
            <Submit className={row}>{pinned ? "Unpin from the space" : "Pin to the top of the space"}</Submit>
          </form>
        )}
        {canModerate && !mine && (
          <form action={spaceModSetStatus} className="border-b border-line">
            <input type="hidden" name="post" value={postId} />
            {replyId && <input type="hidden" name="reply" value={replyId} />}
            <input type="hidden" name="status" value="removed" />
            <Submit className={row}>Remove from this space (moderator)</Submit>
          </form>
        )}
        {mine ? (
          <>
            {!replyId && <Link href={`${COMMUNITY.home}/post/${postId}/edit`} className={row}>Edit</Link>}
            <form action={replyId ? deleteReply : deletePost}>
              <input type="hidden" name="post" value={postId} />
              {replyId && <input type="hidden" name="reply" value={replyId} />}
              <Submit className={row}>Delete</Submit>
            </form>
          </>
        ) : (
          <>
            <ReportForm postId={replyId ? undefined : postId} replyId={replyId} />
            <form action={setBlock} className="border-t border-line p-3">
              <input type="hidden" name="handle" value={author} />
              <input type="hidden" name="block" value="yes" />
              <input type="hidden" name="back" value={back} />
              <Submit className="min-h-11 text-sm text-ink-quiet underline">Block {author}</Submit>
              <p className="text-xs text-ink-faint">You won’t see each other’s posts, replies or chats. They aren’t told.</p>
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
  if (status === "removed") return <p className="text-sm text-ink-faint">A moderator removed this because it didn’t follow the guidelines.</p>;
  return null;
}

/** A post in a list. The whole card opens the conversation; inner links stay usable. */
export function PostListItem({ p, showSpace }: { p: PostCard; showSpace: boolean }) {
  const href = `${COMMUNITY.home}/post/${p.id}`;
  return (
    <article className="group relative flex flex-col gap-3 rounded-3xl border border-line bg-surface p-5 transition-colors hover:border-line-strong md:p-6">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-faint">
        <Author name={p.author} print={p.author_print} />
        {showSpace && <span className="relative z-10">in <Link href={`${COMMUNITY.home}/s/${p.space_slug}`}>{p.space_name}</Link></span>}
        <span>· {when(p.created_at)}</span>
        {p.pinned && <span className="ml-auto inline-flex items-center gap-1 text-xs text-ink-quiet"><Icon name="pin" size={14} />Pinned</span>}
      </div>
      <h3 className="flex flex-wrap items-baseline gap-2 text-xl font-medium leading-snug">
        <Tag tag={p.tag} />
        <Link href={href} className="text-ink no-underline after:absolute after:inset-0 after:rounded-3xl group-hover:underline">{p.title}</Link>
      </h3>
      {p.content_note ? (
        <p className="text-sm text-ink-quiet">Content note: {p.content_note}. Open the post to read it.</p>
      ) : (
        p.body && <p className="line-clamp-3 whitespace-pre-line leading-relaxed text-ink-quiet">{p.body}</p>
      )}
      <StatusNote status={p.status} />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-faint">
        <span className="inline-flex items-center gap-1.5"><Icon name="reply" size={16} />{p.reply_count === 0 ? "No replies yet" : `${p.reply_count} ${p.reply_count === 1 ? "reply" : "replies"}`}</span>
        {p.status === "visible" ? (
          <span className="relative z-10"><ReactionButton postId={p.id} kind="same" on={p.i_said_same} count={p.same_count} /></span>
        ) : (
          p.same_count > 0 && <span className="inline-flex items-center gap-1.5"><Icon name="same" size={16} />{p.same_count} said same</span>
        )}
        {p.care_count > 0 && <span className="inline-flex items-center gap-1.5"><Icon name="care" size={16} />{p.care_count} sent care</span>}
        {p.i_saved && <span className="inline-flex items-center gap-1.5"><Icon name="bookmarkFilled" size={16} />Saved</span>}
        <span className="ml-auto rounded-full border border-lavender px-2.5 py-0.5 text-xs text-ink">{wishLabel(p.wish)}</span>
      </div>
    </article>
  );
}

/** The full post at the top of its conversation. */
export function PostFull({ p, me, team, mod = false }: { p: PostCard; me: string; team: boolean; mod?: boolean }) {
  const mine = p.author_id === me;
  const body = <p className="whitespace-pre-line text-[17px] leading-relaxed">{p.body}</p>;
  return (
    <article aria-labelledby="post-title" className="flex flex-col gap-4 rounded-3xl border border-line-strong bg-surface p-5 md:p-7">
      <div className="flex items-start justify-between gap-3">
        <span className="flex flex-col gap-1.5 text-sm text-ink-faint">
          <span className="flex flex-wrap items-center gap-2">
            <Author name={p.author} print={p.author_print} size={36} />
            <span>· {when(p.created_at)}{p.edited_at ? " · edited" : ""}</span>
          </span>
          <Flair slugs={p.author_flair} />
        </span>
        <span className="flex items-center">
          {p.pinned && <span className="mr-1 inline-flex items-center gap-1 text-xs text-ink-quiet"><Icon name="pin" size={14} />Pinned</span>}
          {p.status === "visible" && <SaveButton postId={p.id} saved={p.i_saved} />}
          {p.status !== "deleted" && (
            <MoreMenu postId={p.id} author={p.author} mine={mine} back={`${COMMUNITY.home}/s/${p.space_slug}`} canPin={team || mod || p.space_host === me} pinned={p.pinned} canModerate={mod && !team} />
          )}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Tag tag={p.tag} />
        <span className="rounded-full border border-lavender px-2.5 py-0.5 text-xs">{wishLabel(p.wish)}</span>
      </div>
      <h1 id="post-title" className="font-display text-3xl font-light leading-tight md:text-4xl">{p.title}</h1>
      <StatusNote status={p.status} />
      {mod && !team && p.status === "removed" && (
        <form action={spaceModSetStatus}>
          <input type="hidden" name="post" value={p.id} />
          <input type="hidden" name="status" value="visible" />
          <Submit className="inline-flex min-h-11 items-center rounded-full border border-line-strong px-5 text-sm text-ink">Restore this post (moderator)</Submit>
        </form>
      )}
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

export function ReplyTree({ replies, post, me, mod = false, publicNote = false }: { replies: Reply[]; post: PostCard; me: string; mod?: boolean; publicNote?: boolean }) {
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
  const iPosted = post.author_id === me;
  const render = (list: Node[]) => (
    <ul className="flex flex-col gap-3">
      {list.filter(keep).map((n) => (
        <li key={n.id} className="flex flex-col gap-2">
          <div className={`flex flex-col gap-2 rounded-2xl border bg-surface p-4 ${n.helped ? "border-[#5be0a0]/60" : "border-line"}`}>
            <span className="flex items-center justify-between gap-2 text-sm text-ink-faint">
              <span className="flex flex-wrap items-center gap-2">
                {n.status === "deleted" ? <span className="font-medium text-ink">Deleted</span> : <Author name={n.author} print={n.author_print} size={24} />}
                <span>· {when(n.created_at)}</span>
                {n.author_id === post.author_id && n.status !== "deleted" && <span className="rounded-full bg-lavender-soft px-2 text-xs text-ink">Poster</span>}
                {n.author_answer && n.status !== "deleted" && <span className="rounded-full bg-[#eef0f2] px-2 text-xs text-ink">said {n.author_answer}</span>}
                {n.helped && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#5be0a0]/15 px-2 text-xs text-ink">
                    <Icon name="helped" size={14} className="text-[#5be0a0]" />Helped {post.author}
                  </span>
                )}
              </span>
              {n.status === "visible" && <MoreMenu postId={post.id} replyId={n.id} author={n.author} mine={n.author_id === me} back={`${COMMUNITY.home}/post/${post.id}`} canModerate={mod} />}
            </span>
            {n.status === "deleted" ? (
              <p className="text-sm text-ink-faint">This reply was deleted.</p>
            ) : n.status === "removed" && n.author_id !== me ? (
              <p className="text-sm text-ink-faint">A moderator removed this reply.</p>
            ) : (
              <>
                <p className="whitespace-pre-line leading-relaxed">{n.body}</p>
                {n.status === "held" && <p className="text-sm text-ink-faint">Only you and the team can see this for now. The team reads replies like this before they go up.</p>}
                {n.status === "removed" && <p className="text-sm text-ink-faint">A moderator removed this reply. Only you can still see it.</p>}
              </>
            )}
            {n.status === "visible" && (
              <div className="flex flex-wrap items-center gap-1">
                <ReactionButton postId={post.id} replyId={n.id} kind="same" on={n.i_said_same} count={n.same_count} />
                {iPosted && n.author_id !== me && (
                  <form action={toggleHelped}>
                    <input type="hidden" name="post" value={post.id} />
                    <input type="hidden" name="reply" value={n.id} />
                    <button type="submit" aria-pressed={n.helped} className={`${pill} ${n.helped ? "border-[#5be0a0]/60 bg-[#5be0a0]/10 font-medium" : "border-line-strong"}`}>
                      <Icon name="helped" size={18} />{n.helped ? "This helped" : "Mark as helpful"}
                    </button>
                  </form>
                )}
                {canReply && n.depth < 3 && <ReplyForm postId={post.id} parentId={n.id} label={`Reply to ${n.author}`} compact publicNote={publicNote} />}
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

/** Peer support, not medical advice, and where to go when it's urgent. */
export function HealthNote() {
  return (
    <p className="rounded-lg border border-line bg-white px-4 py-3 text-sm text-ink-quiet">
      <span className="font-semibold text-ink">{HEALTH_NOTE.short}</span> {HEALTH_NOTE.urgent}
    </p>
  );
}

/** Who can read something: shown on spaces and posts so members know before they write. */
export function Audience({ open, link, what = "post" }: { open: boolean; link?: string; what?: "post" | "space" }) {
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-quiet">
      <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${open ? "bg-lavender-soft text-ink" : "border border-line-strong text-ink"}`}>
        {open ? "Public" : "Members only"}
      </span>
      <span>
        {open
          ? what === "space"
            ? "Anyone can read posts here, even without an account."
            : "Anyone can read this and its replies, even without an account."
          : what === "space"
            ? "Only signed-in members can read posts here."
            : "Only signed-in members can read this."}
      </span>
      {open && link && <Link href={link}>See the public page</Link>}
    </p>
  );
}
