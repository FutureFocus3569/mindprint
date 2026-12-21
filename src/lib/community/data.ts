import "server-only";
import { serverSupabase } from "@/lib/supabase/session";

export type Viewer =
  | { state: "signed-out" }
  | { state: "not-adult" }
  | { state: "needs-handle" }
  | { state: "suspended"; reason: string | null }
  | { state: "closed" }
  | { state: "member"; id: string; handle: string; team: boolean; open: boolean; repliesSeenAt: string };

export type PostCard = {
  id: string;
  space_id: string;
  author_id: string;
  author: string;
  title: string;
  body: string;
  wish: string;
  content_note: string | null;
  status: "visible" | "held" | "removed" | "deleted";
  created_at: string;
  edited_at: string | null;
  last_activity_at: string;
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
  body: string;
  status: "visible" | "held" | "removed" | "deleted";
  created_at: string;
  same_count: number;
  i_said_same: boolean;
};

export type Space = {
  id: string;
  slug: string;
  name: string;
  about: string;
  rule: string;
  about_a_label: boolean;
  hosted_by_team: boolean;
  status: "open" | "hidden";
  created_at: string;
};

/** Who is looking, and what they're allowed to do. */
export async function viewer(): Promise<{ v: Viewer; db: NonNullable<Awaited<ReturnType<typeof serverSupabase>>> | null }> {
  const db = await serverSupabase();
  if (!db) return { v: { state: "signed-out" }, db: null };
  const { data: auth } = await db.auth.getUser();
  if (!auth.user) return { v: { state: "signed-out" }, db };
  const [profile, member, settings] = await Promise.all([
    db.from("profiles").select("adult_confirmed_at, role").eq("id", auth.user.id).maybeSingle(),
    db.from("community_members").select("handle, status, suspended_reason, replies_seen_at").eq("user_id", auth.user.id).maybeSingle(),
    db.from("community_settings").select("open").maybeSingle(),
  ]);
  const p = profile.data as { adult_confirmed_at: string | null; role: string } | null;
  if (!p?.adult_confirmed_at) return { v: { state: "not-adult" }, db };
  const team = p.role === "team";
  const open = Boolean((settings.data as { open?: boolean } | null)?.open);
  const m = member.data as { handle: string; status: string; suspended_reason: string | null; replies_seen_at: string } | null;
  if (!m) return { v: open || team ? { state: "needs-handle" } : { state: "closed" }, db };
  if (m.status === "suspended") return { v: { state: "suspended", reason: m.suspended_reason }, db };
  if (!open && !team) return { v: { state: "closed" }, db };
  return { v: { state: "member", id: auth.user.id, handle: m.handle, team, open, repliesSeenAt: m.replies_seen_at }, db };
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

export type Sort = "new" | "active";

export async function feed(db: DB, opts: { spaceIds?: string[]; sort: Sort; limit?: number; before?: string }) {
  const column = opts.sort === "active" ? "last_activity_at" : "created_at";
  let q = db.from("post_feed").select("*").neq("status", "deleted").order(column, { ascending: false }).limit(opts.limit ?? 30);
  if (opts.spaceIds) q = q.in("space_id", opts.spaceIds.length ? opts.spaceIds : ["00000000-0000-0000-0000-000000000000"]);
  if (opts.before) q = q.lt(column, opts.before);
  const { data } = await q;
  return (data ?? []) as PostCard[];
}

export async function spaceBySlug(db: DB, slug: string) {
  const { data } = await db.from("spaces").select("*").eq("slug", slug).maybeSingle();
  return data as Space | null;
}

export async function postWithReplies(db: DB, id: string) {
  const [post, replies] = await Promise.all([
    db.from("post_feed").select("*").eq("id", id).maybeSingle(),
    db.from("reply_feed").select("*").eq("post_id", id).order("created_at"),
  ]);
  return { post: post.data as PostCard | null, replies: (replies.data ?? []) as Reply[] };
}

/** New replies to my posts and to my replies, since I last looked. */
export async function repliesToMe(db: DB, me: string, since: string) {
  const [myPosts, myReplies] = await Promise.all([
    db.from("posts").select("id").eq("author_id", me).limit(200),
    db.from("comments").select("id").eq("author_id", me).limit(500),
  ]);
  const postIds = ((myPosts.data ?? []) as { id: string }[]).map((r) => r.id);
  const replyIds = ((myReplies.data ?? []) as { id: string }[]).map((r) => r.id);
  if (!postIds.length && !replyIds.length) return [];
  const ors = [
    postIds.length ? `and(post_id.in.(${postIds.join(",")}),parent_id.is.null)` : null,
    replyIds.length ? `parent_id.in.(${replyIds.join(",")})` : null,
  ].filter(Boolean);
  const { data } = await db
    .from("reply_feed")
    .select("id, post_id, author, body, created_at")
    .or(ors.join(","))
    .neq("author_id", me)
    .eq("status", "visible")
    .gt("created_at", since)
    .order("created_at", { ascending: false })
    .limit(10);
  return (data ?? []) as Pick<Reply, "id" | "post_id" | "author" | "body" | "created_at">[];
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
