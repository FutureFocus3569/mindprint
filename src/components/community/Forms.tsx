"use client";

import { startTransition, useActionState, useEffect, useId, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { useRouter } from "next/navigation";
import {
  createPost,
  createReply,
  createSpace,
  deleteMyAccount,
  editPost,
  scheduleQuestion,
  suggestQuestion,
  joinCommunity,
  markChatRead,
  report,
  reportChatMessage,
  requestChat,
  sendChatMessage,
  setSpaceModerator,
  updateProfile,
  type FormState,
} from "@/app/actions/community";
import { CARE_PATTERN, COMMUNITY, CONTENT_NOTES, GUIDELINES, REPORT_REASONS, TAGS, WISHES } from "@/lib/community/config";
import { CHARACTERISTICS } from "@/lib/characteristics";

const input = "w-full rounded-2xl border border-line-strong bg-transparent p-3 text-ink";
const primary = "inline-flex min-h-11 items-center justify-center rounded-full bg-accent-fill px-6 font-medium text-accent-ink disabled:opacity-60";
const quiet = "inline-flex min-h-11 items-center justify-center rounded-full border border-line-strong px-5 text-ink";

export function Submit({ children, className = primary, busy }: { children: React.ReactNode; className?: string; busy?: boolean }) {
  const status = useFormStatus();
  const pending = busy ?? status.pending;
  return (
    <button type="submit" disabled={pending} aria-disabled={pending} className={className}>
      {pending ? "Sending…" : children}
    </button>
  );
}

/**
 * Submits without React's automatic form reset, so what someone typed is kept
 * if the server says no (for example "that name is taken").
 */
function keep(action: (form: FormData) => void) {
  return (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    // Keep the pressed button's name and value, for forms with two buttons.
    const form = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
    startTransition(() => action(form));
  };
}

function Message({ state }: { state: FormState }) {
  if (state.error) return <p role="alert" className="rounded-2xl border border-line-strong bg-lavender-soft p-3 text-sm">{state.error}</p>;
  if (state.ok) return <p role="status" className="text-sm text-ink-quiet">{state.ok}</p>;
  return <p role="status" className="sr-only" />;
}

/** A gentle note when the words suggest someone may be at risk. It never blocks them. */
function CareNote({ text }: { text: string }) {
  if (!CARE_PATTERN.test(text)) return null;
  return (
    <div role="note" className="rounded-2xl border border-lavender bg-lavender-soft p-4 text-sm leading-relaxed">
      <p className="font-medium">It sounds like things might be really hard right now.</p>
      <p className="mt-1">
        You’re welcome to post here, and people here care. This is a peer community, so if you’re in danger or thinking about ending your life,
        please also reach a free, confidential helpline:{" "}
        <a href="https://findahelpline.com" target="_blank" rel="noopener noreferrer">findahelpline.com</a>.
      </p>
      <p className="mt-1 text-ink-quiet">The team will see this post too, so someone can check in.</p>
    </div>
  );
}

function TagChooser({ initial = "" }: { initial?: string | null }) {
  const [tag, setTag] = useState(initial ?? "");
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-medium">Tag <span className="font-normal text-ink-faint">(optional, helps people find it)</span></legend>
      <div className="flex flex-wrap gap-2">
        {[{ value: "", label: "No tag" }, ...TAGS].map((t) => (
          <label key={t.value} className={`flex min-h-11 cursor-pointer items-center rounded-full border px-4 text-sm has-[:focus-visible]:outline-2 ${tag === t.value ? "border-lavender bg-lavender-soft font-medium" : "border-line-strong"}`}>
            <input type="radio" name="tag" value={t.value} checked={tag === t.value} onChange={() => setTag(t.value)} className="sr-only" />
            {t.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function JoinForm({ suggestion, back }: { suggestion: string; back?: string }) {
  const [state, action, pending] = useActionState(joinCommunity, {});
  const id = useId();
  return (
    <form onSubmit={keep(action)} className="flex flex-col gap-5">
      {back && <input type="hidden" name="back" value={back} />}
      <div className="flex flex-col gap-2">
        <label htmlFor={`${id}-h`} className="font-medium">Choose your username</label>
        <p id={`${id}-hint`} className="text-sm text-ink-faint">Not your real name. 3 to 24 letters or numbers. This name is all anyone sees: never your email, real name or photo.</p>
        <input id={`${id}-h`} name="handle" required minLength={3} maxLength={24} pattern="[A-Za-z0-9][A-Za-z0-9_\-]{1,22}[A-Za-z0-9]" defaultValue={suggestion} aria-describedby={`${id}-hint`} autoComplete="off" className={input} />
      </div>
      <fieldset className="flex flex-col gap-3 rounded-3xl border border-line bg-surface p-5">
        <legend className="px-1 font-medium">Our guidelines</legend>
        <ol className="flex flex-col gap-3">
          {GUIDELINES.map((g, i) => (
            <li key={g.t} className="flex gap-3">
              <span aria-hidden="true" className="text-iris">{i + 1}</span>
              <span><span className="font-medium">{g.t}</span> <span className="text-ink-quiet">{g.d}</span></span>
            </li>
          ))}
        </ol>
        <label className="mt-2 flex min-h-11 cursor-pointer items-center gap-3">
          <input type="checkbox" name="agree" value="yes" required className="size-5 accent-[var(--lavender)]" />
          <span>I’m 18 or over and I’ll follow these guidelines.</span>
        </label>
      </fieldset>
      <Message state={state} />
      <Submit busy={pending}>{back ? "Save" : "Join"}</Submit>
    </form>
  );
}

/** Says, right by the button, who will be able to read what they're about to send. */
function ReaderNote({ open, what }: { open: boolean; what: "post" | "reply" }) {
  return (
    <p className="text-sm text-ink-quiet">
      <span className="font-semibold text-ink">{open ? "Public: " : "Members only: "}</span>
      {open
        ? `anyone on the internet can read your ${what}, even without an account. They’ll see your username, never your name or email.`
        : `only signed-in members can read your ${what}.`}
    </p>
  );
}

export function PostComposer({ spaceId, spaceName, startOpen = false, isPublic = false }: { spaceId: string; spaceName: string; startOpen?: boolean; isPublic?: boolean }) {
  const [open, setOpen] = useState(startOpen);
  const [state, action, pending] = useActionState(createPost, {});
  const [text, setText] = useState("");
  const [wish, setWish] = useState("anything");
  const [note, setNote] = useState("");
  const id = useId();
  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="min-h-13 w-full rounded-full bg-accent-fill px-6 text-[17px] font-medium text-accent-ink">
        Share something
      </button>
    );
  return (
    <form onSubmit={keep(action)} className="flex flex-col gap-4 rounded-3xl border border-line-strong bg-surface p-5">
      <input type="hidden" name="space" value={spaceId} />
      <p className="text-sm text-ink-faint">Posting in {spaceName}</p>
      <div className="flex flex-col gap-2">
        <label htmlFor={`${id}-t`} className="font-medium">Title</label>
        <input id={`${id}-t`} name="title" required minLength={3} maxLength={140} autoFocus onChange={(e) => setText(e.target.value)} className={input} />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor={`${id}-b`} className="font-medium">What’s on your mind? <span className="font-normal text-ink-faint">(optional)</span></label>
        <textarea id={`${id}-b`} name="body" rows={5} maxLength={6000} onChange={(e) => setText(e.target.value)} className={input} />
      </div>
      <CareNote text={text} />
      <TagChooser />
      <PollFields />
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">How would you like people to reply?</legend>
        <div className="flex flex-wrap gap-2">
          {WISHES.map((w) => (
            <label key={w.value} className={`flex min-h-11 cursor-pointer items-center rounded-full border px-4 text-sm has-[:focus-visible]:outline-2 ${wish === w.value ? "border-lavender bg-lavender-soft font-medium" : "border-line-strong"}`}>
              <input type="radio" name="wish" value={w.value} checked={wish === w.value} onChange={() => setWish(w.value)} className="sr-only" />
              {w.label}
            </label>
          ))}
        </div>
        {wish === "just-listen" && <p className="text-sm text-ink-faint">People can send care but can’t reply with words.</p>}
      </fieldset>
      <div className="flex flex-col gap-2">
        <label htmlFor={`${id}-n`} className="text-sm font-medium">Content note <span className="font-normal text-ink-faint">(folds your post away until someone chooses to read it)</span></label>
        <select id={`${id}-n`} name="note" value={note} onChange={(e) => setNote(e.target.value)} className={`${input} min-h-11`}>
          <option value="">None needed</option>
          {CONTENT_NOTES.map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      </div>
      <ReaderNote open={isPublic && !note} what="post" />
      {isPublic && note && <p className="-mt-2 text-sm text-ink-faint">Posts with a content note stay members-only, even in a public space.</p>}
      <Message state={state} />
      <div className="flex flex-wrap gap-2">
        <Submit busy={pending}>Post</Submit>
        <button type="button" onClick={() => setOpen(false)} className={quiet}>Not now</button>
      </div>
    </form>
  );
}

export function EditPostForm({ post }: { post: { id: string; title: string; body: string; content_note: string | null; tag: string | null } }) {
  const [state, action, pending] = useActionState(editPost, {});
  const id = useId();
  return (
    <form onSubmit={keep(action)} className="flex flex-col gap-4">
      <input type="hidden" name="post" value={post.id} />
      <label htmlFor={`${id}-t`} className="font-medium">Title</label>
      <input id={`${id}-t`} name="title" required minLength={3} maxLength={140} defaultValue={post.title} className={input} />
      <label htmlFor={`${id}-b`} className="font-medium">Post</label>
      <textarea id={`${id}-b`} name="body" rows={6} maxLength={6000} defaultValue={post.body} className={input} />
      <TagChooser initial={post.tag} />
      <label htmlFor={`${id}-n`} className="text-sm font-medium">Content note</label>
      <select id={`${id}-n`} name="note" defaultValue={post.content_note ?? ""} className={`${input} min-h-11`}>
        <option value="">None needed</option>
        {CONTENT_NOTES.map((n) => <option key={n} value={n}>{n}</option>)}
      </select>
      <Message state={state} />
      <Submit busy={pending}>Save changes</Submit>
    </form>
  );
}

export function ReplyForm({ postId, parentId, label, compact = false, publicNote = false }: { postId: string; parentId?: string; label: string; compact?: boolean; publicNote?: boolean }) {
  const ref = useRef<HTMLFormElement>(null);
  const [open, setOpen] = useState(!compact);
  const [text, setText] = useState("");
  const [state, action, pending] = useActionState(async (prev: FormState, form: FormData) => {
    const result = await createReply(prev, form);
    if (result.ok) {
      ref.current?.reset();
      setText("");
      if (compact) setOpen(false);
    }
    return result;
  }, {});
  const id = useId();
  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="min-h-11 rounded-full px-3 text-sm text-ink-quiet underline-offset-4 hover:underline">
        {label}
      </button>
    );
  return (
    <form ref={ref} onSubmit={keep(action)} className="flex w-full flex-col gap-2">
      <input type="hidden" name="post" value={postId} />
      {parentId && <input type="hidden" name="parent" value={parentId} />}
      <label htmlFor={`${id}-r`} className="text-sm text-ink-quiet">{label}</label>
      <textarea id={`${id}-r`} name="body" required rows={compact ? 3 : 4} maxLength={3000} autoFocus={compact} onChange={(e) => setText(e.target.value)} className={input} />
      <CareNote text={text} />
      <ReaderNote open={publicNote} what="reply" />
      <Message state={state} />
      <div className="flex gap-2">
        <Submit className={`${primary} px-5 text-sm`} busy={pending}>Send reply</Submit>
        {compact && <button type="button" onClick={() => setOpen(false)} className={`${quiet} text-sm`}>Cancel</button>}
      </div>
    </form>
  );
}

export function ReportForm({ postId, replyId }: { postId?: string; replyId?: string }) {
  const [state, action, pending] = useActionState(report, {});
  const id = useId();
  if (state.ok) return <p role="status" className="p-3 text-sm">{state.ok}</p>;
  return (
    <form onSubmit={keep(action)} className="flex flex-col gap-3 p-3">
      {postId && <input type="hidden" name="post" value={postId} />}
      {replyId && <input type="hidden" name="reply" value={replyId} />}
      <fieldset className="flex flex-col gap-1">
        <legend className="mb-1 text-sm font-medium">What’s wrong?</legend>
        {REPORT_REASONS.map((r) => (
          <label key={r.value} className="flex min-h-10 cursor-pointer items-center gap-2 text-sm">
            <input type="radio" name="reason" value={r.value} required className="accent-[var(--lavender)]" />
            {r.label}
          </label>
        ))}
      </fieldset>
      <label htmlFor={`${id}-n`} className="text-sm">Anything the team should know? <span className="text-ink-faint">(optional)</span></label>
      <textarea id={`${id}-n`} name="note" rows={2} maxLength={1000} className={input} />
      <Message state={state} />
      <Submit className={`${primary} self-start px-5 text-sm`} busy={pending}>Send to the team</Submit>
    </form>
  );
}

export function NewSpaceForm() {
  const [state, action, pending] = useActionState(createSpace, {});
  const id = useId();
  return (
    <form onSubmit={keep(action)} className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <label htmlFor={`${id}-n`} className="font-medium">What’s it about?</label>
        <p id={`${id}-nh`} className="text-sm text-ink-faint">Name an experience, not a diagnosis, so anyone who relates feels welcome. For example “Forgetting to eat”.</p>
        <input id={`${id}-n`} name="name" required minLength={3} maxLength={48} aria-describedby={`${id}-nh`} className={input} />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor={`${id}-a`} className="font-medium">Who is it for, and what would people talk about?</label>
        <textarea id={`${id}-a`} name="about" required minLength={10} maxLength={280} rows={3} className={input} />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor={`${id}-r`} className="font-medium">One house rule <span className="font-normal text-ink-faint">(optional)</span></label>
        <input id={`${id}-r`} name="rule" maxLength={200} placeholder="Be kind, every family is different." className={input} />
      </div>
      <label className="flex min-h-11 cursor-pointer items-center gap-3">
        <input type="checkbox" name="label" value="yes" className="size-5 accent-[var(--lavender)]" />
        <span>This space is about a diagnosis or identity <span className="text-ink-faint">(we won’t suggest it to people automatically)</span></span>
      </label>
      <p className="text-sm text-ink-quiet">New spaces start <span className="font-semibold text-ink">members-only</span>. You can make yours public later, so anyone can read it without an account.</p>
      <Message state={state} />
      <Submit busy={pending}>Start this space</Submit>
    </form>
  );
}

export function ProfileForm({ bio, flair, usesPrint, hasPrint, chat }: { bio: string; flair: string[]; usesPrint: boolean; hasPrint: boolean; chat: string }) {
  const [state, action, pending] = useActionState(updateProfile, {});
  const [picked, setPicked] = useState<string[]>(flair);
  const id = useId();
  const toggle = (slug: string) => setPicked((p) => (p.includes(slug) ? p.filter((x) => x !== slug) : p.length >= 3 ? p : [...p, slug]));
  return (
    <form onSubmit={keep(action)} className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <label htmlFor={`${id}-b`} className="font-medium">A line about you <span className="font-normal text-ink-faint">(optional)</span></label>
        <input id={`${id}-b`} name="bio" maxLength={200} defaultValue={bio} placeholder="Birds, maps and old radios." className={input} />
      </div>
      {COMMUNITY.mindprintBits && (<>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 font-medium">Flair: up to three traits beside your name <span className="font-normal text-ink-faint">({picked.length} of 3)</span></legend>
        <p className="text-sm text-ink-faint">Only choose what you’re happy for other members to see.</p>
        <div className="flex flex-wrap gap-2">
          {CHARACTERISTICS.map((c) => {
            const on = picked.includes(c.slug);
            return (
              <label key={c.slug} className={`flex min-h-11 cursor-pointer items-center rounded-full border px-4 text-sm has-[:focus-visible]:outline-2 ${on ? "border-lavender bg-lavender-soft font-medium" : "border-line-strong"} ${!on && picked.length >= 3 ? "opacity-50" : ""}`}>
                <input type="checkbox" name="flair" value={c.slug} checked={on} onChange={() => toggle(c.slug)} className="sr-only" />
                {c.name}
              </label>
            );
          })}
        </div>
      </fieldset>
      <label className="flex min-h-11 cursor-pointer items-center gap-3">
        <input type="checkbox" name="print" value="yes" defaultChecked={usesPrint} disabled={!hasPrint} className="size-5 accent-[var(--lavender)]" />
        <span>Use my Mindprint artwork as my picture {!hasPrint && <span className="text-ink-faint">(save your Mindprint to your account first)</span>}</span>
      </label>
      </>)}
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 font-medium">Chat requests</legend>
        <label className="flex min-h-11 cursor-pointer items-center gap-3"><input type="radio" name="chat" value="members" defaultChecked={chat !== "nobody"} className="accent-[var(--lavender)]" />Members can send me a request</label>
        <label className="flex min-h-11 cursor-pointer items-center gap-3"><input type="radio" name="chat" value="nobody" defaultChecked={chat === "nobody"} className="accent-[var(--lavender)]" />Nobody, for now</label>
      </fieldset>
      <Message state={state} />
      <Submit busy={pending}>Save profile</Submit>
    </form>
  );
}

export function ChatRequestForm({ handle }: { handle: string }) {
  const [state, action, pending] = useActionState(requestChat, {});
  const id = useId();
  return (
    <form onSubmit={keep(action)} className="flex flex-col gap-3">
      <input type="hidden" name="handle" value={handle} />
      <label htmlFor={`${id}-h`} className="font-medium">Say hello to {handle}</label>
      <p className="text-sm text-ink-faint">They’ll see only this message until they accept. If they decline, you can’t send another.</p>
      <textarea id={`${id}-h`} name="hello" required minLength={2} maxLength={300} rows={3} className={input} placeholder="Hi, I saw your post about…" />
      <Message state={state} />
      <Submit busy={pending}>Send chat request</Submit>
    </form>
  );
}

export function ChatComposer({ chatId }: { chatId: string }) {
  const ref = useRef<HTMLFormElement>(null);
  const [text, setText] = useState("");
  const [state, action, pending] = useActionState(async (prev: FormState, form: FormData) => {
    const r = await sendChatMessage(prev, form);
    if (r.ok) {
      ref.current?.reset();
      setText("");
    }
    return r;
  }, {});
  const id = useId();
  return (
    <form ref={ref} onSubmit={keep(action)} className="sticky bottom-20 flex flex-col gap-2 rounded-3xl border border-line-strong bg-surface-solid p-3 md:bottom-4">
      <input type="hidden" name="chat" value={chatId} />
      <label htmlFor={`${id}-m`} className="sr-only">Message</label>
      <div className="flex items-end gap-2">
        <textarea id={`${id}-m`} name="body" required rows={2} maxLength={2000} onChange={(e) => setText(e.target.value)} className={`${input} min-h-12 flex-1 resize-none`} placeholder="Write a message" />
        <Submit busy={pending} className={`${primary} shrink-0`}>Send</Submit>
      </div>
      <CareNote text={text} />
      {state.error && <Message state={state} />}
    </form>
  );
}

export function ChatReportForm({ messageId }: { messageId: string }) {
  const [state, action, pending] = useActionState(reportChatMessage, {});
  if (state.ok) return <p role="status" className="p-3 text-sm">{state.ok}</p>;
  return (
    <form onSubmit={keep(action)} className="flex flex-col gap-2 p-3">
      <input type="hidden" name="message" value={messageId} />
      <fieldset className="flex flex-col gap-1">
        <legend className="mb-1 text-sm font-medium">What’s wrong with this message?</legend>
        {REPORT_REASONS.map((r) => (
          <label key={r.value} className="flex min-h-10 cursor-pointer items-center gap-2 text-sm">
            <input type="radio" name="reason" value={r.value} required className="accent-[var(--lavender)]" />
            {r.label}
          </label>
        ))}
      </fieldset>
      <p className="text-xs text-ink-faint">Only this message goes to the team. They can’t read the rest of your chat.</p>
      <Message state={state} />
      <Submit busy={pending} className={`${primary} self-start px-5 text-sm`}>Send to the team</Submit>
    </form>
  );
}

/** Marks a chat as read once it's on screen. */
export function MarkChatRead({ chatId }: { chatId: string }) {
  useEffect(() => {
    const form = new FormData();
    form.set("chat", chatId);
    startTransition(() => markChatRead(form));
  }, [chatId]);
  return null;
}

/** The space's host adds or removes moderators by name. */
export function ModeratorForm({ spaceId }: { spaceId: string }) {
  const [state, action, pending] = useActionState(setSpaceModerator, {});
  const id = useId();
  return (
    <form onSubmit={keep(action)} className="flex flex-col gap-2">
      <input type="hidden" name="space" value={spaceId} />
      <label htmlFor={`${id}-h`} className="text-sm font-medium">Add or remove a moderator</label>
      <p className="text-xs text-ink-faint">They need to be a member of this space. Up to five.</p>
      <input id={`${id}-h`} name="handle" maxLength={24} autoComplete="off" className={input} />
      <div className="flex flex-wrap gap-2">
        <button type="submit" name="on" value="yes" disabled={pending} className={`${primary} text-sm`}>Make moderator</button>
        <button type="submit" name="on" value="no" disabled={pending} className={`${quiet} text-sm`}>Remove</button>
      </div>
      <Message state={state} />
    </form>
  );
}

/** Deleting an account is permanent, so it asks for DELETE typed out. */
export function DeleteAccountForm() {
  const [state, action, pending] = useActionState(deleteMyAccount, {});
  const id = useId();
  return (
    <form onSubmit={keep(action)} className="flex flex-col gap-2">
      <label htmlFor={`${id}-c`} className="text-sm">
        This permanently deletes your account and everything you’ve written: posts, replies, chats and badges. It can’t be undone. Type <strong>DELETE</strong> to confirm.
      </label>
      <input id={`${id}-c`} name="confirm" autoComplete="off" className={input} />
      <Message state={state} />
      <Submit className={`${quiet} self-start text-sm`} busy={pending}>Delete my account</Submit>
    </form>
  );
}

/** Two to five answer boxes, with a button for more. */
function OptionFields({ start = 2, labels }: { start?: number; labels?: string[] }) {
  const [count, setCount] = useState(Math.max(start, labels?.length ?? 0));
  const id = useId();
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-sm font-medium">Answers people can pick</legend>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex flex-col gap-1">
          <label htmlFor={`${id}-${i}`} className="sr-only">Answer {i + 1}</label>
          <input id={`${id}-${i}`} name="option" maxLength={80} required={i < 2} defaultValue={labels?.[i] ?? ""} placeholder={`Answer ${i + 1}`} className={input} />
        </div>
      ))}
      {count < 5 && (
        <button type="button" onClick={() => setCount(count + 1)} className="self-start text-sm text-iris underline">Add another answer</button>
      )}
    </fieldset>
  );
}

/** Optional poll on a new post. */
function PollFields() {
  const [on, setOn] = useState(false);
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-line p-4">
      <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-medium">
        <input type="checkbox" name="poll" value="yes" checked={on} onChange={(e) => setOn(e.target.checked)} className="size-5 accent-[var(--lavender)]" />
        Add a poll
      </label>
      {on && (
        <>
          <p className="text-xs text-ink-faint">Your title is the question. People see the results once they’ve answered.</p>
          <OptionFields />
        </>
      )}
    </div>
  );
}

export function SuggestQuestionForm({ spaces }: { spaces: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState(suggestQuestion, {});
  const id = useId();
  if (state.ok) return <p role="status" className="rounded-3xl bg-lavender-soft p-5">{state.ok}</p>;
  return (
    <form onSubmit={keep(action)} className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <label htmlFor={`${id}-q`} className="font-medium">Your question</label>
        <input id={`${id}-q`} name="question" required minLength={8} maxLength={160} placeholder="Do you…?" className={input} />
      </div>
      <OptionFields start={3} />
      <div className="flex flex-col gap-2">
        <label htmlFor={`${id}-s`} className="text-sm font-medium">Which {spaces.length ? "space" : ""} fits best?</label>
        <select id={`${id}-s`} name="space" defaultValue="" className={`${input} min-h-11`}>
          <option value="">Not sure</option>
          {spaces.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </div>
      <Message state={state} />
      <Submit busy={pending}>Send suggestion</Submit>
    </form>
  );
}

/** Team: schedule a daily question, from scratch or from a member's suggestion. */
export function ScheduleQuestionForm({ spaces, preset, nextDay }: { spaces: { id: string; name: string }[]; preset?: { id: string; question: string; options: string[]; space_id: string | null }; nextDay: string }) {
  const [state, action, pending] = useActionState(scheduleQuestion, {});
  const id = useId();
  return (
    <form onSubmit={keep(action)} className="flex flex-col gap-4">
      {preset && <input type="hidden" name="suggestion" value={preset.id} />}
      <div className="flex flex-col gap-2">
        <label htmlFor={`${id}-q`} className="font-medium">Question</label>
        <input id={`${id}-q`} name="question" required minLength={8} maxLength={160} defaultValue={preset?.question} className={input} />
      </div>
      <OptionFields start={3} labels={preset?.options} />
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <label htmlFor={`${id}-s`} className="text-sm font-medium">Space</label>
          <select id={`${id}-s`} name="space" required defaultValue={preset?.space_id ?? spaces[0]?.id} className={`${input} min-h-11`}>
            {spaces.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor={`${id}-d`} className="text-sm font-medium">Day (goes up at 6am NZ time)</label>
          <input id={`${id}-d`} type="date" name="day" required defaultValue={nextDay} className={`${input} min-h-11`} />
        </div>
      </div>
      <Message state={state} />
      <Submit busy={pending}>Schedule</Submit>
    </form>
  );
}

/** Reddit's "Create post" bar: pick where it goes, then write it there. */
export function CreatePostBar({ spaces, home }: { spaces: { slug: string; name: string }[]; home: string }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const id = useId();
  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="flex min-h-13 w-full items-center gap-3 rounded-full border border-line-strong bg-white px-5 text-left text-ink-quiet hover:border-[var(--lavender)]">
        <span aria-hidden="true" className="text-xl leading-none text-iris">+</span> Create a post
      </button>
    );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const slug = new FormData(e.currentTarget).get("space");
        if (slug) router.push(`${home}/s/${slug}?compose=1#write`);
      }}
      className="flex flex-col gap-3 rounded-3xl border border-line-strong bg-white p-4 sm:flex-row sm:items-end"
    >
      <div className="flex flex-1 flex-col gap-1.5">
        <label htmlFor={`${id}-s`} className="text-sm font-medium">Which space is it for?</label>
        <select id={`${id}-s`} name="space" required defaultValue="" autoFocus className={`${input} min-h-11`}>
          <option value="" disabled>Choose a space</option>
          {spaces.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}
        </select>
      </div>
      <div className="flex gap-2">
        <button type="submit" className={`${primary} px-5`}>Write it</button>
        <button type="button" onClick={() => setOpen(false)} className={quiet}>Cancel</button>
      </div>
    </form>
  );
}
