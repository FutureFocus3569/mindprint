import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { teamMember } from "@/lib/deep-report/team";
import { modDismiss, modSetChatMessage, modSetOpen, modSetSpace, modSetStatus, modSuspend } from "@/app/actions/community";
import { COMMUNITY, REPORT_REASONS } from "@/lib/community/config";
import { when } from "@/lib/community/data";

export const metadata: Metadata = { title: "Community moderation" };

type Report = {
  id: string;
  reason: string;
  note: string | null;
  created_at: string;
  post_id: string | null;
  comment_id: string | null;
  chat_message_id: string | null;
};
type Item = { id: string; kind: "post" | "reply" | "chat"; post_id?: string; title?: string; body: string; status: string; author_id: string };

const REASON: Record<string, string> = {
  ...Object.fromEntries(REPORT_REASONS.map((r) => [r.value, r.label])),
  "auto-care": "⚠ May need support (automatic)",
  "auto-hold": "Held by the kindness check (automatic)",
};

export default function CommunityModeration() {
  return (
    <Suspense fallback={<p className="py-10 text-ink-quiet">Loading…</p>}>
      <Moderation />
    </Suspense>
  );
}

async function Moderation() {
  const team = await teamMember();
  if (!team) return <p className="py-16 text-center text-ink-quiet">This page is for the Mindprint team. <Link href="/signin">Sign in</Link></p>;
  const db = team.supabase;
  const [settings, reports, spaces, log] = await Promise.all([
    db.from("community_settings").select("open").maybeSingle(),
    db.from("community_reports").select("id, reason, note, created_at, post_id, comment_id, chat_message_id").eq("status", "open").order("created_at").limit(100),
    db.from("spaces").select("id, slug, name, status, hosted_by_team, created_at").order("created_at", { ascending: false }),
    db.from("mod_actions").select("id, action, note, created_at").order("created_at", { ascending: false }).limit(15),
  ]);
  const open = Boolean((settings.data as { open?: boolean } | null)?.open);
  const rs = (reports.data ?? []) as Report[];
  const postIds = [...new Set(rs.map((r) => r.post_id).filter(Boolean))] as string[];
  const commentIds = [...new Set(rs.map((r) => r.comment_id).filter(Boolean))] as string[];
  const chatIds = [...new Set(rs.map((r) => r.chat_message_id).filter(Boolean))] as string[];
  const [posts, comments, chats] = await Promise.all([
    postIds.length ? db.from("posts").select("id, title, body, status, author_id").in("id", postIds) : { data: [] },
    commentIds.length ? db.from("comments").select("id, post_id, body, status, author_id").in("id", commentIds) : { data: [] },
    chatIds.length ? db.from("chat_messages").select("id, body, status, author_id:sender_id").in("id", chatIds) : { data: [] },
  ]);
  const items = new Map<string, Item>([
    ...((posts.data ?? []) as Omit<Item, "kind">[]).map((i) => ({ ...i, kind: "post" as const })),
    ...((comments.data ?? []) as Omit<Item, "kind">[]).map((i) => ({ ...i, kind: "reply" as const })),
    ...((chats.data ?? []) as Omit<Item, "kind">[]).map((i) => ({ ...i, kind: "chat" as const })),
  ].map((i) => [i.id, i]));
  const authorIds = [...new Set([...items.values()].map((i) => i.author_id))];
  const { data: authors } = authorIds.length
    ? await db.from("community_members").select("user_id, handle, status").in("user_id", authorIds)
    : { data: [] };
  const who = new Map(((authors ?? []) as { user_id: string; handle: string; status: string }[]).map((a) => [a.user_id, a]));

  // One card per post or reply, with every report about it.
  const groups = new Map<string, Report[]>();
  for (const r of rs) {
    const k = (r.post_id ?? r.comment_id ?? r.chat_message_id)!;
    groups.set(k, [...(groups.get(k) ?? []), r]);
  }
  const btn = "inline-flex min-h-11 items-center rounded-full border border-line-strong px-4 text-sm text-ink";

  return (
    <div className="flex flex-col gap-8">
      <h1 className="font-display text-3xl font-light md:text-4xl">{COMMUNITY.name}: moderation</h1>

      <section className="flex flex-col gap-3 rounded-3xl border border-line-strong bg-surface p-5">
        <h2 className="text-lg font-medium">{open ? "Open to all signed-in adults" : "Team only"}</h2>
        <p className="text-sm text-ink-quiet">
          {open
            ? "Members can read, post and reply. Closing it hides everything from members again; nothing is deleted."
            : "Only team accounts can see it. Open it once there’s a named moderator checking this page at least daily, and the guidelines are final."}
        </p>
        <form action={modSetOpen}>
          <input type="hidden" name="open" value={open ? "no" : "yes"} />
          <button className={open ? btn : "inline-flex min-h-11 items-center rounded-full bg-accent-fill px-5 font-medium text-accent-ink"}>
            {open ? "Close to members" : `Open ${COMMUNITY.name} to members`}
          </button>
        </form>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-medium">To check ({groups.size})</h2>
        {groups.size === 0 && <p className="text-ink-quiet">Nothing waiting. Held posts and reports appear here.</p>}
        <ul className="flex flex-col gap-4">
          {[...groups.entries()].map(([id, list]) => {
            const item = items.get(id);
            if (!item) return null;
            const isReply = item.kind === "reply";
            const isChat = item.kind === "chat";
            const author = who.get(item.author_id);
            const care = list.some((r) => r.reason === "auto-care" || r.reason === "worried");
            const link = isChat ? null : `${COMMUNITY.home}/post/${isReply ? item.post_id : item.id}`;
            return (
              <li key={id} className={`flex flex-col gap-3 rounded-3xl border bg-surface p-5 ${care ? "border-lavender" : "border-line-strong"}`}>
                <div className="flex flex-wrap justify-between gap-2 text-sm text-ink-faint">
                  <span>{isChat ? "Private chat message" : isReply ? "Reply" : "Post"} by <span className="font-medium text-ink">{author?.handle ?? "unknown"}</span>{author?.status === "suspended" ? " (paused)" : ""} · now {item.status}</span>
                  {link ? <Link href={link}>Open in context</Link> : <span>Only this reported message is visible to the team</span>}
                </div>
                {item.kind === "post" && <p className="font-medium">{item.title}</p>}
                <p className="whitespace-pre-line text-ink-quiet">{item.body || "(no text)"}</p>
                <ul className="flex flex-col gap-1 text-sm">
                  {list.map((r) => (
                    <li key={r.id}>
                      <span className="font-medium">{REASON[r.reason] ?? r.reason}</span> · {when(r.created_at)}{r.note ? ` · “${r.note}”` : ""}
                    </li>
                  ))}
                </ul>
                {care && <p className="rounded-2xl bg-lavender-soft p-3 text-sm">Someone may need support. Consider replying kindly with helpline information (findahelpline.com). Leave the post up unless it breaks a guideline.</p>}
                <div className="flex flex-wrap gap-2">
                  <form action={isChat ? modSetChatMessage : modSetStatus}>
                    <input type="hidden" name={isChat ? "message" : isReply ? "reply" : "post"} value={id} />
                    <input type="hidden" name="status" value="visible" />
                    <button className={btn}>{item.status === "held" ? "Approve and show" : "Keep it up"}</button>
                  </form>
                  <form action={isChat ? modSetChatMessage : modSetStatus}>
                    <input type="hidden" name={isChat ? "message" : isReply ? "reply" : "post"} value={id} />
                    <input type="hidden" name="status" value="removed" />
                    <button className={btn}>Remove</button>
                  </form>
                  {list.length > 0 && item.status !== "held" && (
                    <form action={modDismiss}>
                      {list.map((r) => <input key={r.id} type="hidden" name="report" value={r.id} />)}
                      <button className={btn}>Dismiss</button>
                    </form>
                  )}
                  {author && author.status !== "suspended" && (
                    <form action={modSuspend} className="flex flex-wrap gap-2">
                      <input type="hidden" name="member" value={item.author_id} />
                      <input type="hidden" name="suspend" value="yes" />
                      <label className="sr-only" htmlFor={`why-${id}`}>Reason for pausing {author.handle}</label>
                      <input id={`why-${id}`} name="reason" placeholder="Reason they’ll see" className="min-h-11 rounded-full border border-line-strong bg-transparent px-4 text-sm" />
                      <button className={btn}>Pause {author.handle}</button>
                    </form>
                  )}
                  {author?.status === "suspended" && (
                    <form action={modSuspend}>
                      <input type="hidden" name="member" value={item.author_id} />
                      <input type="hidden" name="suspend" value="no" />
                      <button className={btn}>Unpause {author.handle}</button>
                    </form>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-medium">{COMMUNITY.spaces[0].toUpperCase() + COMMUNITY.spaces.slice(1)}</h2>
        <ul className="flex flex-col divide-y divide-line rounded-3xl border border-line bg-surface">
          {((spaces.data ?? []) as { id: string; slug: string; name: string; status: string; hosted_by_team: boolean; created_at: string }[]).map((s) => (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
              <span>
                <Link href={`${COMMUNITY.home}/s/${s.slug}`}>{s.name}</Link>
                <span className="text-sm text-ink-faint"> · {s.hosted_by_team ? "team" : `member, ${when(s.created_at)}`}{s.status === "hidden" ? " · hidden" : ""}</span>
              </span>
              <form action={modSetSpace}>
                <input type="hidden" name="space" value={s.id} />
                <input type="hidden" name="status" value={s.status === "open" ? "hidden" : "open"} />
                <button className={btn}>{s.status === "open" ? "Hide" : "Show again"}</button>
              </form>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-xl font-medium">Recent team actions</h2>
        <ul className="text-sm text-ink-quiet">
          {((log.data ?? []) as { id: number; action: string; note: string | null; created_at: string }[]).map((l) => (
            <li key={l.id}>{when(l.created_at)} · {l.action}{l.note ? ` · ${l.note}` : ""}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
