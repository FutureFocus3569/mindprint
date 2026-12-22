import type { Metadata } from "next";
import Link from "next/link";
import { CommunityShell } from "@/components/community/Shell";
import { ChatComposer, ChatReportForm, MarkChatRead, Submit } from "@/components/community/Forms";
import { Icon } from "@/components/community/Icons";
import { PersonPrint } from "@/components/member/PersonPrint";
import { chatById, when } from "@/lib/community/data";
import { COMMUNITY } from "@/lib/community/config";
import { answerChat, closeChat, setBlock } from "@/app/actions/community";

/** Signed-in pages: render per request rather than streaming a static shell. */
export const instant = false;

export const metadata: Metadata = { title: "Chat" };

export default function ChatPage({ params }: PageProps<"/member/community/chats/[id]">) {
  return (
    <CommunityShell>
      {async (me, db) => {
        const { id } = await params;
        const chat = /^[0-9a-f-]{36}$/.test(id) ? await chatById(db, id, me.id) : null;
        if (!chat) return <p className="py-16 text-center text-ink-quiet">This chat isn’t here. <Link href={`${COMMUNITY.home}/chats`}>All chats</Link></p>;
        const small = "inline-flex min-h-11 items-center rounded-full px-4 text-sm";
        return (
          <div className="flex max-w-[760px] flex-col gap-4 py-6 md:py-8">
            <MarkChatRead chatId={chat.id} />
            <div className="flex items-center justify-between gap-3 border-b border-line pb-4">
              <span className="flex items-center gap-3">
                <Link href={`${COMMUNITY.home}/chats`} aria-label="All chats" className="inline-flex size-11 items-center justify-center rounded-full text-ink-quiet hover:bg-lavender-soft"><Icon name="back" /></Link>
                <PersonPrint name={chat.other.handle} answers={chat.other.avatar_answers} size={40} />
                <Link href={`${COMMUNITY.home}/u/${chat.other.handle}`} className="text-lg font-medium text-ink">{chat.other.handle}</Link>
              </span>
              <details className="relative">
                <summary className="inline-flex size-11 cursor-pointer list-none items-center justify-center rounded-full text-ink-quiet hover:bg-lavender-soft [&::-webkit-details-marker]:hidden">
                  <Icon name="more" /><span className="sr-only">Chat options</span>
                </summary>
                <div className="absolute right-0 z-20 mt-1 w-64 rounded-2xl border border-line-strong bg-surface-solid p-2 shadow-xl">
                  <form action={setBlock}>
                    <input type="hidden" name="handle" value={chat.other.handle} /><input type="hidden" name="block" value="yes" />
                    <input type="hidden" name="back" value={`${COMMUNITY.home}/chats`} />
                    <Submit className="flex min-h-11 w-full items-center rounded-xl px-3 text-left text-ink hover:bg-lavender-soft">Block {chat.other.handle}</Submit>
                  </form>
                  <form action={closeChat}>
                    <input type="hidden" name="chat" value={chat.id} />
                    <Submit className="flex min-h-11 w-full items-center rounded-xl px-3 text-left text-ink hover:bg-lavender-soft">End this chat</Submit>
                  </form>
                  <p className="px-3 pb-1 text-xs text-ink-faint">To report a message, use the ··· beside it.</p>
                </div>
              </details>
            </div>

            <p className="flex items-center gap-2 text-xs text-ink-faint"><Icon name="shield" size={16} />Private between you two. The team only sees a message if one of you reports it.</p>

            <ol className="flex flex-col gap-3" aria-label="Conversation">
              {chat.messages.map((m) => {
                const mine = m.sender_id === me.id;
                return (
                  <li key={m.id} className={`flex items-end gap-1 ${mine ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-[80%] rounded-3xl px-4 py-2.5 ${mine ? "rounded-br-md bg-accent-fill text-accent-ink" : "rounded-bl-md border border-line bg-surface"}`}>
                      <p className="whitespace-pre-line leading-relaxed">{m.body}</p>
                      <p className={`mt-1 text-[11px] ${mine ? "opacity-70" : "text-ink-faint"}`}>
                        {when(m.created_at)}{m.status === "held" ? " · held for the team to read" : m.status === "removed" ? " · removed by the team" : ""}
                      </p>
                    </div>
                    {!mine && (
                      <details className="relative">
                        <summary className="inline-flex size-9 cursor-pointer list-none items-center justify-center rounded-full text-ink-faint hover:bg-lavender-soft [&::-webkit-details-marker]:hidden">
                          <Icon name="more" size={16} /><span className="sr-only">Report this message</span>
                        </summary>
                        <div className="absolute left-0 z-20 mt-1 w-[min(300px,80vw)] rounded-2xl border border-line-strong bg-surface-solid shadow-xl"><ChatReportForm messageId={m.id} /></div>
                      </details>
                    )}
                  </li>
                );
              })}
            </ol>

            {chat.status === "active" && <ChatComposer chatId={chat.id} />}
            {chat.status === "requested" && chat.incoming && (
              <div className="flex flex-wrap items-center gap-2 rounded-3xl border border-lavender bg-surface p-4">
                <span className="mr-auto">{chat.other.handle} would like to chat.</span>
                <form action={answerChat}><input type="hidden" name="chat" value={chat.id} /><input type="hidden" name="accept" value="yes" /><Submit className={`${small} bg-accent-fill font-medium text-accent-ink`}>Accept</Submit></form>
                <form action={answerChat}><input type="hidden" name="chat" value={chat.id} /><input type="hidden" name="accept" value="no" /><Submit className={`${small} border border-line-strong text-ink`}>Decline</Submit></form>
              </div>
            )}
            {chat.status === "requested" && !chat.incoming && <p className="text-center text-sm text-ink-faint">Waiting for {chat.other.handle} to accept. You can send more once they do.</p>}
            {(chat.status === "closed" || chat.status === "declined") && <p className="text-center text-sm text-ink-faint">This chat has ended.</p>}
          </div>
        );
      }}
    </CommunityShell>
  );
}
