import type { Metadata } from "next";
import Link from "next/link";
import { CommunityShell } from "@/components/community/Shell";
import { Submit } from "@/components/community/Forms";
import { PersonPrint } from "@/components/member/PersonPrint";
import { chatList, when } from "@/lib/community/data";
import { COMMUNITY } from "@/lib/community/config";
import { answerChat } from "@/app/actions/community";

export const metadata: Metadata = { title: "Chats" };

export default function ChatsPage() {
  return (
    <CommunityShell>
      {async (me, db) => {
        const chats = await chatList(db, me.id);
        const requests = chats.filter((c) => c.status === "requested" && c.incoming);
        const rest = chats.filter((c) => !(c.status === "requested" && c.incoming));
        const btn = "inline-flex min-h-11 items-center rounded-full px-5 text-sm";
        return (
          <div className="flex max-w-[760px] flex-col gap-6 py-6 md:py-10">
            <h1 className="font-display text-4xl font-light">Chats</h1>
            {requests.length > 0 && (
              <section aria-labelledby="req-heading" className="flex flex-col gap-3">
                <h2 id="req-heading" className="text-lg font-medium">Chat requests</h2>
                <p className="text-sm text-ink-faint">Nothing else reaches you unless you accept. They aren’t told if you decline.</p>
                <ul className="flex flex-col gap-3">
                  {requests.map((c) => (
                    <li key={c.id} className="flex flex-col gap-3 rounded-3xl border border-lavender bg-surface p-5">
                      <span className="flex items-center gap-3">
                        <PersonPrint name={c.other} answers={c.other_print} size={40} />
                        <span className="flex flex-col">
                          <Link href={`${COMMUNITY.home}/u/${c.other}`} className="font-medium text-ink">{c.other}</Link>
                          <span className="text-xs text-ink-faint">{when(c.last_message_at)}</span>
                        </span>
                      </span>
                      <p className="rounded-2xl bg-lavender-soft p-3">{c.preview}</p>
                      <div className="flex flex-wrap gap-2">
                        <form action={answerChat}>
                          <input type="hidden" name="chat" value={c.id} /><input type="hidden" name="accept" value="yes" />
                          <Submit className={`${btn} bg-accent-fill font-medium text-accent-ink`}>Accept</Submit>
                        </form>
                        <form action={answerChat}>
                          <input type="hidden" name="chat" value={c.id} /><input type="hidden" name="accept" value="no" />
                          <Submit className={`${btn} border border-line-strong text-ink`}>Decline</Submit>
                        </form>
                        <Link href={`${COMMUNITY.home}/chats/${c.id}`} className={`${btn} text-ink-quiet`}>Report or block</Link>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <section aria-label="Your chats">
              {rest.length === 0 ? (
                <p className="rounded-3xl border border-line bg-surface p-6 text-ink-quiet">
                  No chats yet. To start one, open someone’s profile and send a chat request. They choose whether to accept.
                </p>
              ) : (
                <ul className="flex flex-col divide-y divide-line overflow-hidden rounded-3xl border border-line bg-surface">
                  {rest.map((c) => (
                    <li key={c.id}>
                      <Link href={`${COMMUNITY.home}/chats/${c.id}`} className="flex items-center gap-3 px-5 py-4 text-ink no-underline hover:bg-lavender-soft">
                        <PersonPrint name={c.other} answers={c.other_print} size={44} />
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span className="flex justify-between gap-2">
                            <span className={c.unread ? "font-semibold" : "font-medium"}>{c.other}</span>
                            <span className="shrink-0 text-xs text-ink-faint">{when(c.last_message_at)}</span>
                          </span>
                          <span className={`truncate text-sm ${c.unread ? "text-ink" : "text-ink-faint"}`}>
                            {c.status === "requested" ? "Waiting for them to accept" : c.preview}
                          </span>
                        </span>
                        {c.unread && <span className="size-2.5 rounded-full bg-[var(--lavender)]"><span className="sr-only">New</span></span>}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        );
      }}
    </CommunityShell>
  );
}
