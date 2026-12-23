import "server-only";
import { serverSupabase } from "@/lib/supabase/session";

export type Viewer =
  | { state: "signed-out" }
  | { state: "not-adult" }
  | { state: "needs-handle" }
  | { state: "suspended"; reason: string | null }
  | { state: "closed" }
  | { state: "member"; id: string; handle: string; team: boolean; open: boolean; print: Record<string, number> | null };

export type PostCard = {
  id: string;
  space_id: string;
  author_id: string;
  author: string;
  author_print: Record<string, number> | null;
  author_flair: string[];
  title: string;
  body: string;
  wish: string;
  content_note: string | null;
  status: "visible" | "held" | "removed" | "deleted";
  tag: string | null;
  pinned: boolean;
  created_at: string;
  edited_at: string | null;
  last_activity_at: string;
  space_host: string | null;
  i_saved: boolean;
  space_slug: string;
  space_name: string;
  reply_count: number;
  same_count: number;
  care_count: number;
  i_said_same: boolean;
  i_sent_care: boolean;
};

export type Reply = {
  id: string;
  post_id: string;
  parent_id: string | null;
  depth: number;
  author_id: string;
  author: string;
  author_print: Record<string, number> | null;
  body: string;
  status: "visible" | "held" | "removed" | "deleted";
  helped: boolean;
  created_at: string;
  same_count: number;
  i_said_same: boolean;
  author_answer: string | null;
};

export type Space = {
  id: string;
  slug: string;
  name: string;
  about: string;
  rule: string;
  about_a_label: boolean;
  hosted_by_team: boolean;
  created_by: string | null;
  status: "open" | "hidden";
  is_public: boolean;
  public_since: string | null;
  created_at: string;
};

/**
 * Whether people who aren't signed in can read a post. Mirrors the database's
 * post_is_public rule (which is what actually decides), so the app can say so
 * beside the post and reply boxes.
 */
export function readableByAnyone(space: Pick<Space, "is_public" | "public_since">, post?: { created_at: string; content_note: string | null; status: string }) {
  if (!space.is_public || !space.public_since) return false;
  if (!post) return true;
  return post.status === "visible" && !post.content_note && Date.parse(post.created_at) >= Date.parse(space.public_since);
}

/** Who is looking, and what they're allowed to do. */
export async function viewer(): Promise<{ v: Viewer; db: NonNullable<Awaited<ReturnType<typeof serverSupabase>>> | null }> {
  const db = await serverSupabase();
  if (!db) return { v: { state: "signed-out" }, db: null };
  const { data: auth } = await db.auth.getUser();
  if (!auth.user) return { v: { state: "signed-out" }, db };
  const [profile, member, settings] = await Promise.all([
    db.from("profiles").select("adult_confirmed_at, role").eq("id", auth.user.id).maybeSingle(),
    db.from("community_members").select("handle, status, suspended_reason, avatar_answers").eq("user_id", auth.user.id).maybeSingle(),
    db.from("community_settings").select("open").maybeSingle(),
  ]);
  const p = profile.data as { adult_confirmed_at: string | null; role: string } | null;
  if (!p?.adult_confirmed_at) return { v: { state: "not-adult" }, db };
  const team = p.role === "team";
  const open = Boolean((settings.data as { open?: boolean } | null)?.open);
  const m = member.data as { handle: string; status: string; suspended_reason: string | null; avatar_answers: Record<string, number> | null } | null;
  if (!m) return { v: open || team ? { state: "needs-handle" } : { state: "closed" }, db };
  if (m.status === "suspended") return { v: { state: "suspended", reason: m.suspended_reason }, db };
  if (!open && !team) return { v: { state: "closed" }, db };
  return { v: { state: "member", id: auth.user.id, handle: m.handle, team, open, print: m.avatar_answers }, db };
}

type DB = NonNullable<Awaited<ReturnType<typeof serverSupabase>>>;

export async function allSpaces(db: DB, userId: string) {
  const [spaces, mine] = await Promise.all([
    db.from("spaces").select("*").order("name"),
    db.from("space_members").select("space_id").eq("user_id", userId),
  ]);
  const joined = new Set(((mine.data ?? []) as { space_id: string }[]).map((r) => r.space_id));
  return ((spaces.data ?? []) as Space[]).map((s) => ({ ...s, joined: joined.has(s.id) }));
}

/** Members and posts this week, per open space. Counts only. */
export async function spaceStats(db: DB) {
  const { data } = await db.rpc("space_stats");
  return new Map(((data ?? []) as { space_id: string; members: number; posts_this_week: number }[]).map((r) => [r.space_id, { members: Number(r.members), week: Number(r.posts_this_week) }]));
}

export type Sort = "new" | "active" | "hot" | "top";

const POST_COLUMNS =
  "id, space_id, author_id, author, author_print, author_flair, title, body, wish, content_note, status, tag, pinned, created_at, edited_at, last_activity_at, space_slug, space_name, space_host, reply_count, same_count, care_count, i_said_same, i_sent_care, i_saved";

export async function feed(
  db: DB,
  opts: { spaceIds?: string[]; sort: Sort; limit?: number; before?: string; pinnedFirst?: boolean; tag?: string; search?: string; authorId?: string; ids?: string[] },
) {
  if (opts.sort === "hot" || opts.sort === "top") {
    const { data } = await db
      .rpc("ranked_posts", { p_sort: opts.sort, p_space_ids: opts.spaceIds ?? null, p_tag: opts.tag ?? null, p_limit: opts.limit ?? 30 })
      .select(POST_COLUMNS);
    return (data ?? []) as unknown as PostCard[];
  }
  const column = opts.sort === "active" ? "last_activity_at" : "created_at";
  let q = db.from("post_feed").select(POST_COLUMNS).neq("status", "deleted");
  if (opts.pinnedFirst) q = q.order("pinned", { ascending: false });
  q = q.order(column, { ascending: false }).limit(opts.limit ?? 30);
  if (opts.tag) q = q.eq("tag", opts.tag);
  if (opts.search) q = q.textSearch("search", opts.search, { type: "websearch", config: "english" });
  if (opts.authorId) q = q.eq("author_id", opts.authorId).eq("status", "visible");
  if (opts.ids) q = q.in("id", opts.ids.length ? opts.ids : ["00000000-0000-0000-0000-000000000000"]);
  if (opts.spaceIds) q = q.in("space_id", opts.spaceIds.length ? opts.spaceIds : ["00000000-0000-0000-0000-000000000000"]);
  if (opts.before) q = q.lt(column, opts.before);
  const { data } = await q;
  return (data ?? []) as unknown as PostCard[];
}

export async function spaceBySlug(db: DB, slug: string) {
  const { data } = await db.from("spaces").select("*").eq("slug", slug).maybeSingle();
  return data as Space | null;
}

export async function postWithReplies(db: DB, id: string) {
  const [post, replies] = await Promise.all([
    db.from("post_feed").select(POST_COLUMNS).eq("id", id).maybeSingle(),
    db.from("reply_feed").select("*").eq("post_id", id).order("created_at"),
  ]);
  return { post: post.data as unknown as PostCard | null, replies: (replies.data ?? []) as Reply[] };
}

export async function myBlocks(db: DB, me: string) {
  const { data } = await db.from("blocks").select("blocked_id").eq("blocker_id", me);
  const ids = ((data ?? []) as { blocked_id: string }[]).map((b) => b.blocked_id);
  if (!ids.length) return [];
  const { data: members } = await db.from("community_members").select("handle").in("user_id", ids);
  return ((members ?? []) as { handle: string }[]).map((m) => m.handle);
}

/** "3 hours ago", "Tuesday", "12 Dec". */
export function when(iso: string, now = Date.now()) {
  const d = new Date(iso);
  const mins = Math.round((now - d.getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs} hour${hrs === 1 ? "" : "s"} ago`;
  const days = Math.round(hrs / 24);
  if (days < 7) return d.toLocaleDateString("en-NZ", { weekday: "long" });
  return d.toLocaleDateString("en-NZ", { day: "numeric", month: "short" });
}

export type Profile = {
  user_id: string;
  handle: string;
  bio: string;
  flair: string[];
  avatar_answers: Record<string, number> | null;
  created_at: string;
  chat_requests: "members" | "nobody";
  helped_count: number;
  post_count: number;
};

export async function profileByHandle(db: DB, handle: string) {
  const { data } = await db.from("member_profiles").select("*").ilike("handle", handle.replace(/[%\\]/g, "").replace(/_/g, "\\_")).maybeSingle();
  if (!data) return null;
  const p = data as Profile;
  const { data: badges } = await db.from("member_badges").select("badge, awarded_at").eq("user_id", p.user_id).order("awarded_at");
  return { ...p, badges: (badges ?? []) as { badge: string; awarded_at: string }[] };
}

export type Notice = {
  id: number;
  kind: "reply" | "helped" | "badge" | "chat-request" | "chat-accepted" | "chat-message";
  actor: string | null;
  post_id: string | null;
  comment_id: string | null;
  chat_id: string | null;
  badge: string | null;
  created_at: string;
  read_at: string | null;
  post_title: string | null;
};

export async function notices(db: DB, limit = 40) {
  const { data } = await db
    .from("notifications")
    .select("id, kind, post_id, comment_id, chat_id, badge, created_at, read_at, actor:community_members!notifications_actor_id_fkey(handle), post:posts(title)")
    .order("created_at", { ascending: false })
    .limit(limit);
  type Row = Omit<Notice, "actor" | "post_title"> & { actor: { handle: string } | null; post: { title: string } | null };
  return ((data ?? []) as unknown as Row[]).map((r) => ({ ...r, actor: r.actor?.handle ?? null, post_title: r.post?.title ?? null })) as Notice[];
}

/** Whether there is anything new: a dot, never a number. */
export async function unread(db: DB, me: string) {
  const [n, chats] = await Promise.all([
    db.from("notifications").select("kind").is("read_at", null).limit(50),
    db.from("chats").select("id").eq("recipient_id", me).eq("status", "requested").limit(1),
  ]);
  const kinds = ((n.data ?? []) as { kind: string }[]).map((r) => r.kind);
  return {
    notices: kinds.some((k) => !k.startsWith("chat")),
    chats: kinds.some((k) => k.startsWith("chat")) || (chats.data ?? []).length > 0,
  };
}

export type ChatSummary = {
  id: string;
  status: "requested" | "active" | "declined" | "closed";
  incoming: boolean;
  other: string;
  other_print: Record<string, number> | null;
  last_message_at: string;
  preview: string;
  unread: boolean;
};

export async function chatList(db: DB, me: string) {
  const { data } = await db
    .from("chats")
    .select(
      "id, status, requester_id, recipient_id, last_message_at, requester:community_members!chats_requester_id_fkey(handle, avatar_answers), recipient:community_members!chats_recipient_id_fkey(handle, avatar_answers)",
    )
    .in("status", ["requested", "active"])
    .order("last_message_at", { ascending: false })
    .limit(50);
  type M = { handle: string; avatar_answers: Record<string, number> | null };
  const rows = (data ?? []) as unknown as { id: string; status: ChatSummary["status"]; requester_id: string; recipient_id: string; last_message_at: string; requester: M; recipient: M }[];
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id);
  const [msgs, reads] = await Promise.all([
    db.from("chat_messages").select("chat_id, body, sender_id, created_at").in("chat_id", ids).order("created_at", { ascending: false }).limit(200),
    db.from("chat_reads").select("chat_id, read_at").in("chat_id", ids),
  ]);
  const last = new Map<string, { body: string; sender_id: string; created_at: string }>();
  for (const m of (msgs.data ?? []) as { chat_id: string; body: string; sender_id: string; created_at: string }[]) if (!last.has(m.chat_id)) last.set(m.chat_id, m);
  const readAt = new Map(((reads.data ?? []) as { chat_id: string; read_at: string }[]).map((r) => [r.chat_id, r.read_at]));
  return rows.map((r) => {
    const incoming = r.recipient_id === me;
    const other = incoming ? r.requester : r.recipient;
    const m = last.get(r.id);
    return {
      id: r.id,
      status: r.status,
      incoming,
      other: other.handle,
      other_print: other.avatar_answers,
      last_message_at: r.last_message_at,
      preview: m ? m.body.slice(0, 80) : "",
      unread: Boolean(m && m.sender_id !== me && (!readAt.get(r.id) || readAt.get(r.id)! < m.created_at)),
    } satisfies ChatSummary;
  });
}

export async function chatById(db: DB, id: string, me: string) {
  const { data } = await db
    .from("chats")
    .select("id, status, requester_id, recipient_id, requester:community_members!chats_requester_id_fkey(handle, avatar_answers), recipient:community_members!chats_recipient_id_fkey(handle, avatar_answers)")
    .eq("id", id)
    .maybeSingle();
  if (!data) return null;
  type M = { handle: string; avatar_answers: Record<string, number> | null };
  const c = data as unknown as { id: string; status: ChatSummary["status"]; requester_id: string; recipient_id: string; requester: M; recipient: M };
  const { data: msgs } = await db.from("chat_messages").select("id, sender_id, body, status, created_at").eq("chat_id", id).order("created_at").limit(500);
  const incoming = c.recipient_id === me;
  return {
    id: c.id,
    status: c.status,
    incoming,
    other: incoming ? c.requester : c.recipient,
    messages: (msgs ?? []) as { id: string; sender_id: string; body: string; status: string; created_at: string }[],
  };
}

export async function savedPostIds(db: DB, me: string) {
  const { data } = await db.from("saved_posts").select("post_id").eq("user_id", me).order("saved_at", { ascending: false }).limit(100);
  return ((data ?? []) as { post_id: string }[]).map((r) => r.post_id);
}

/* ---- Questions: answer first, then meet your people ---- */

export type Question = {
  id: string;
  post_id: string;
  kind: "daily" | "poll";
  options: string[];
  question: string;
  space_id: string;
  space_slug: string;
  space_name: string;
  created_at: string;
  status: string;
  answer_count: number;
  reply_count: number;
  my_choice: number | null;
};
export type Result = { choice: number; label: string; people: number; mine: boolean };
export type Person = { handle: string; avatar_answers: Record<string, number> | null; flair: string[]; chat_requests: string; their_answer: string; matched: number; compared: number };

const Q_COLUMNS = "id, post_id, kind, options, question, space_id, space_slug, space_name, created_at, status, answer_count, reply_count, my_choice";

/** The latest daily questions, newest first. The first is today's. */
export async function dailyQuestions(db: DB, limit = 8) {
  const { data } = await db.from("question_feed").select(Q_COLUMNS).eq("kind", "daily").eq("status", "visible").order("created_at", { ascending: false }).limit(limit);
  return (data ?? []) as Question[];
}

export async function questionById(db: DB, id: string) {
  const { data } = await db.from("question_feed").select(Q_COLUMNS).eq("id", id).maybeSingle();
  return data as Question | null;
}

export async function questionForPost(db: DB, postId: string) {
  const { data } = await db.from("question_feed").select(Q_COLUMNS).eq("post_id", postId).maybeSingle();
  return data as Question | null;
}

/** Counts per answer, or null if you haven't answered yet. */
export async function questionResults(db: DB, id: string) {
  const { data, error } = await db.rpc("question_results", { p_question: id });
  return error ? null : ((data ?? []) as Result[]);
}

export async function peopleFor(db: DB, id: string, same: boolean) {
  const { data, error } = await db.rpc("people_for_question", { p_question: id, p_same: same });
  return error ? null : ((data ?? []) as Person[]);
}
