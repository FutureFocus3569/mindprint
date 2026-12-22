import type { Metadata } from "next";
import Link from "next/link";
import { CommunityShell } from "@/components/community/Shell";
import { Badge } from "@/components/community/Parts";
import { Submit } from "@/components/community/Forms";
import { Icon, type IconName } from "@/components/community/Icons";
import { notices, when, type Notice } from "@/lib/community/data";
import { BADGES, COMMUNITY } from "@/lib/community/config";
import { markNotificationsRead } from "@/app/actions/community";

export const metadata: Metadata = { title: "Notifications" };

function describe(n: Notice, handle: string): { icon: IconName; text: React.ReactNode; href: string } {
  const post = n.post_id ? `${COMMUNITY.home}/post/${n.post_id}` : COMMUNITY.home;
  const chat = n.chat_id ? `${COMMUNITY.home}/chats/${n.chat_id}` : `${COMMUNITY.home}/chats`;
  switch (n.kind) {
    case "reply":
      return { icon: "reply", text: <><b>{n.actor}</b> replied{n.post_title ? <> in “{n.post_title}”</> : null}</>, href: post };
    case "helped":
      return { icon: "helped", text: <><b>{n.actor}</b> said your reply helped them{n.post_title ? <> in “{n.post_title}”</> : null}</>, href: post };
    case "badge":
      return { icon: "shield", text: <>You earned a badge: <Badge id={n.badge ?? ""} size="sm" /> {BADGES[n.badge ?? ""]?.about}</>, href: `${COMMUNITY.home}/u/${handle}` };
    case "chat-request":
      return { icon: "chat", text: <><b>{n.actor}</b> sent you a chat request</>, href: `${COMMUNITY.home}/chats` };
    case "chat-accepted":
      return { icon: "chat", text: <><b>{n.actor}</b> accepted your chat request</>, href: chat };
    default:
      return { icon: "chat", text: <>New message from <b>{n.actor}</b></>, href: chat };
  }
}

export default function NotificationsPage() {
  return (
    <CommunityShell>
      {async (me, db) => {
        const list = await notices(db);
        const anyUnread = list.some((n) => !n.read_at);
        return (
          <div className="flex max-w-[760px] flex-col gap-5 py-6 md:py-10">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h1 className="font-display text-4xl font-light">Notifications</h1>
              {anyUnread && <form action={markNotificationsRead}><Submit className="min-h-11 text-sm text-ink-quiet underline">Mark all as read</Submit></form>}
            </div>
            {list.length === 0 ? (
              <p className="rounded-3xl border border-line bg-surface p-6 text-ink-quiet">Nothing yet. Replies to you, badges and chat requests show up here.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-line overflow-hidden rounded-3xl border border-line bg-surface">
                {list.map((n) => {
                  const d = describe(n, me.handle);
                  return (
                    <li key={n.id}>
                      <Link href={d.href} className={`flex items-start gap-3 px-5 py-4 text-ink no-underline hover:bg-lavender-soft ${n.read_at ? "" : "bg-lavender-soft/60"}`}>
                        <span className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-line-strong text-ink-quiet"><Icon name={d.icon} size={18} /></span>
                        <span className="flex flex-1 flex-col gap-0.5">
                          <span className="leading-snug [&_b]:font-semibold">{d.text}</span>
                          <span className="text-xs text-ink-faint">{when(n.created_at)}</span>
                        </span>
                        {!n.read_at && <span className="mt-2 size-2.5 shrink-0 rounded-full bg-[var(--lavender)]"><span className="sr-only">New</span></span>}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
            <p className="text-sm text-ink-faint">Signed in as {me.handle}.</p>
          </div>
        );
      }}
    </CommunityShell>
  );
}
