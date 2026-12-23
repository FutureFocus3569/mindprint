"use server";

import { revalidatePath, updateTag } from "next/cache";
import { PUBLIC_TAG } from "@/lib/community/public";
import { redirect } from "next/navigation";
import { serverSupabase } from "@/lib/supabase/session";
import { COMMUNITY, CONTENT_NOTES, TAGS, WISHES } from "@/lib/community/config";
import { CHARACTERISTICS } from "@/lib/characteristics";

export type FormState = { error?: string; ok?: string };

const str = (f: FormData, k: string, max = 6000) => String(f.get(k) ?? "").trim().slice(0, max);

/** Anything a visitor might see changed: drop the cached public pages straight away. */
const publicChanged = () => updateTag(PUBLIC_TAG);

async function db() {
  const supabase = await serverSupabase();
  if (!supabase) throw new Error("Sign-in isn’t switched on");
  return supabase;
}

/** For simple buttons: stop with a clear message if the database said no. */
function must(res: { error: { message: string } | null }) {
  if (res.error) {
    console.error("Community action failed", res.error.message);
    throw new Error(friendly(res.error.message));
  }
}

/** Database errors we wrote ourselves are friendly; anything else gets a calm general message. */
function friendly(message: string) {
  if (/permission|violates|syntax|function|column|relation/i.test(message)) return "Something went wrong. Please try again.";
  return message;
}

export async function joinCommunity(_: FormState, form: FormData): Promise<FormState> {
  if (form.get("agree") !== "yes") return { error: "Please read and agree to the guidelines first." };
  const { error } = await (await db()).rpc("join_community", { p_handle: str(form, "handle", 24) });
  if (error) return { error: friendly(error.message) };
  revalidatePath(COMMUNITY.home, "layout");
  const back = str(form, "back", 200);
  redirect(back.startsWith(`${COMMUNITY.home}/`) ? `${back}?saved=1` : `${COMMUNITY.home}/spaces?welcome=1`);
}

export async function setSpaceMembership(form: FormData) {
  const space = str(form, "space", 40);
  must(await (await db()).rpc("join_space", { p_space: space, p_join: form.get("join") === "yes" }));
  revalidatePath(COMMUNITY.home, "layout");
}

export async function createSpace(_: FormState, form: FormData): Promise<FormState> {
  const name = str(form, "name", 48);
  const about = str(form, "about", 280);
  if (name.length < 3) return { error: "Please give it a name of at least 3 letters." };
  if (about.length < 10) return { error: "Please say a little about what it’s for." };
  const { data, error } = await (await db()).rpc("create_space", {
    p_name: name,
    p_about: about,
    p_rule: str(form, "rule", 200),
    p_about_a_label: form.get("label") === "yes",
  });
  if (error) return { error: friendly(error.message) };
  revalidatePath(COMMUNITY.home, "layout");
  redirect(`${COMMUNITY.home}/s/${data as string}`);
}

export async function createPost(_: FormState, form: FormData): Promise<FormState> {
  const title = str(form, "title", 140);
  const body = str(form, "body", 6000);
  const wish = str(form, "wish", 20);
  const note = str(form, "note", 60);
  if (title.length < 3) return { error: "Please add a short title." };
  const tag = str(form, "tag", 20);
  const poll = form.get("poll") === "yes" ? form.getAll("option").map((o) => String(o).trim().slice(0, 80)).filter(Boolean) : [];
  if (form.get("poll") === "yes" && (poll.length < 2 || poll.length > 5)) return { error: "A poll needs 2 to 5 answers." };
  const supabase = await db();
  const { data, error } = await supabase.rpc("create_post", {
    p_tag: TAGS.some((t) => t.value === tag) ? tag : null,
    p_space: str(form, "space", 40),
    p_title: title,
    p_body: body,
    p_wish: WISHES.some((w) => w.value === wish) ? wish : "anything",
    p_content_note: CONTENT_NOTES.includes(note) ? note : null,
  });
  if (error) return { error: friendly(error.message) };
  if (poll.length) {
    const added = await supabase.rpc("add_poll", { p_post: data as string, p_options: poll });
    if (added.error) console.error("Poll not added", added.error.message);
  }
  publicChanged();
  revalidatePath(COMMUNITY.home, "layout");
  redirect(`${COMMUNITY.home}/post/${data as string}`);
}

export async function editPost(_: FormState, form: FormData): Promise<FormState> {
  const id = str(form, "post", 40);
  const note = str(form, "note", 60);
  const { error } = await (await db()).rpc("edit_post", {
    p_post: id,
    p_title: str(form, "title", 140),
    p_body: str(form, "body", 6000),
    p_content_note: CONTENT_NOTES.includes(note) ? note : null,
  });
  if (error) return { error: friendly(error.message) };
  const tag = str(form, "tag", 20);
  await (await db()).rpc("set_post_tag", { p_post: id, p_tag: TAGS.some((t) => t.value === tag) ? tag : "" });
  publicChanged();
  revalidatePath(`${COMMUNITY.home}/post/${id}`);
  redirect(`${COMMUNITY.home}/post/${id}`);
}

export async function deletePost(form: FormData) {
  const id = str(form, "post", 40);
  must(await (await db()).rpc("delete_my_post", { p_post: id }));
  publicChanged();
  revalidatePath(COMMUNITY.home, "layout");
  redirect(`${COMMUNITY.home}/post/${id}`);
}

export async function createReply(_: FormState, form: FormData): Promise<FormState> {
  const post = str(form, "post", 40);
  const body = str(form, "body", 3000);
  if (!body) return { error: "Write something first." };
  const { error } = await (await db()).rpc("create_reply", { p_post: post, p_parent: str(form, "parent", 40) || null, p_body: body });
  if (error) return { error: friendly(error.message) };
  publicChanged();
  revalidatePath(`${COMMUNITY.home}/post/${post}`);
  return { ok: "Sent." };
}

export async function deleteReply(form: FormData) {
  must(await (await db()).rpc("delete_my_reply", { p_reply: str(form, "reply", 40) }));
  publicChanged();
  revalidatePath(`${COMMUNITY.home}/post/${str(form, "post", 40)}`);
}

export async function toggleReaction(form: FormData) {
  const post = str(form, "post", 40) || null;
  const reply = str(form, "reply", 40) || null;
  must(await (await db()).rpc("toggle_reaction", { p_post: reply ? null : post, p_reply: reply, p_kind: str(form, "kind", 10) }));
  publicChanged();
  revalidatePath(COMMUNITY.home, "layout");
}

export async function report(_: FormState, form: FormData): Promise<FormState> {
  const reason = str(form, "reason", 20);
  if (!reason) return { error: "Please choose a reason." };
  const reply = str(form, "reply", 40) || null;
  const { error } = await (await db()).rpc("report_content", {
    p_post: reply ? null : str(form, "post", 40) || null,
    p_reply: reply,
    p_reason: reason,
    p_note: str(form, "note", 1000),
  });
  if (error) return { error: friendly(error.message) };
  return { ok: "Thank you. The team will read this, and the person won’t know who reported it." };
}

export async function setBlock(form: FormData) {
  const handle = str(form, "handle", 24);
  const block = form.get("block") === "yes";
  must(await (await db()).rpc("set_block", { p_handle: handle, p_block: block }));
  revalidatePath(COMMUNITY.home, "layout");
  const back = str(form, "back", 200);
  redirect(back.startsWith("/member/") ? back : `${COMMUNITY.home}/settings`);
}

export async function markRepliesSeen() {
  must(await (await db()).rpc("mark_replies_seen"));
  revalidatePath(COMMUNITY.home);
}

/* ---- Team ---- */

export async function modSetStatus(form: FormData) {
  const reply = str(form, "reply", 40) || null;
  must(await (await db()).rpc("mod_set_status", {
    p_post: reply ? null : str(form, "post", 40),
    p_reply: reply,
    p_status: str(form, "status", 10),
    p_note: str(form, "note", 500) || null,
  }));
  publicChanged();
  revalidatePath("/team/community");
  revalidatePath(COMMUNITY.home, "layout");
}

export async function modDismiss(form: FormData) {
  const supabase = await db();
  for (const id of form.getAll("report").map(String).slice(0, 50)) must(await supabase.rpc("mod_dismiss_report", { p_report: id }));
  revalidatePath("/team/community");
}

export async function modSuspend(form: FormData) {
  must(await (await db()).rpc("mod_suspend", {
    p_member: str(form, "member", 40),
    p_suspend: form.get("suspend") === "yes",
    p_reason: str(form, "reason", 500) || null,
  }));
  publicChanged();
  revalidatePath("/team/community");
}

export async function modSetSpace(form: FormData) {
  must(await (await db()).rpc("mod_set_space", { p_space: str(form, "space", 40), p_status: str(form, "status", 10) }));
  publicChanged();
  revalidatePath("/team/community");
  revalidatePath(COMMUNITY.home, "layout");
}

export async function modSetOpen(form: FormData) {
  must(await (await db()).rpc("mod_set_open", { p_open: form.get("open") === "yes" }));
  publicChanged();
  revalidatePath("/team/community");
  revalidatePath(COMMUNITY.home, "layout");
}

/* ---- Profiles, saving, helped, pins ---- */

export async function updateProfile(_: FormState, form: FormData): Promise<FormState> {
  const { error } = await (await db()).rpc("update_profile", {
    p_bio: str(form, "bio", 200),
    p_flair: form.getAll("flair").map(String).filter((f) => CHARACTERISTICS.some((c) => c.slug === f)).slice(0, 3),
    p_use_print: form.get("print") === "yes",
    p_chat_requests: form.get("chat") === "nobody" ? "nobody" : "members",
  });
  if (error) return { error: friendly(error.message) };
  publicChanged();
  revalidatePath(COMMUNITY.home, "layout");
  return { ok: "Saved." };
}

export async function toggleSaved(form: FormData) {
  must(await (await db()).rpc("toggle_saved", { p_post: str(form, "post", 40) }));
  revalidatePath(COMMUNITY.home, "layout");
}

export async function toggleHelped(form: FormData) {
  must(await (await db()).rpc("toggle_helped", { p_reply: str(form, "reply", 40) }));
  publicChanged();
  revalidatePath(`${COMMUNITY.home}/post/${str(form, "post", 40)}`);
}

export async function setPinned(form: FormData) {
  must(await (await db()).rpc("set_pinned", { p_post: str(form, "post", 40), p_pinned: form.get("pinned") === "yes" }));
  revalidatePath(COMMUNITY.home, "layout");
}

export async function markNotificationsRead() {
  must(await (await db()).rpc("mark_notifications_read"));
  revalidatePath(COMMUNITY.home, "layout");
}

/* ---- Chat ---- */

export async function requestChat(_: FormState, form: FormData): Promise<FormState> {
  const { data, error } = await (await db()).rpc("request_chat", { p_handle: str(form, "handle", 24), p_hello: str(form, "hello", 300) });
  if (error) return { error: friendly(error.message) };
  revalidatePath(`${COMMUNITY.home}/chats`, "layout");
  redirect(`${COMMUNITY.home}/chats/${data as string}`);
}

export async function answerChat(form: FormData) {
  const id = str(form, "chat", 40);
  const accept = form.get("accept") === "yes";
  must(await (await db()).rpc("answer_chat", { p_chat: id, p_accept: accept }));
  revalidatePath(`${COMMUNITY.home}/chats`, "layout");
  redirect(accept ? `${COMMUNITY.home}/chats/${id}` : `${COMMUNITY.home}/chats`);
}

export async function closeChat(form: FormData) {
  must(await (await db()).rpc("close_chat", { p_chat: str(form, "chat", 40) }));
  revalidatePath(`${COMMUNITY.home}/chats`, "layout");
  redirect(`${COMMUNITY.home}/chats`);
}

export async function sendChatMessage(_: FormState, form: FormData): Promise<FormState> {
  const id = str(form, "chat", 40);
  const body = str(form, "body", 2000);
  if (!body) return { error: "Write something first." };
  const { error } = await (await db()).rpc("send_chat_message", { p_chat: id, p_body: body });
  if (error) return { error: friendly(error.message) };
  revalidatePath(`${COMMUNITY.home}/chats/${id}`);
  return { ok: "Sent." };
}

export async function reportChatMessage(_: FormState, form: FormData): Promise<FormState> {
  const { error } = await (await db()).rpc("report_chat_message", {
    p_message: str(form, "message", 40),
    p_reason: str(form, "reason", 20),
    p_note: str(form, "note", 1000),
  });
  if (error) return { error: friendly(error.message) };
  return { ok: "Thank you. The team can now read this one message, and nothing else in your chat." };
}

/* ---- Team: badges and chat reports ---- */

export async function modAward(form: FormData) {
  must(await (await db()).rpc("mod_award", { p_member: str(form, "member", 40), p_badge: str(form, "badge", 20), p_give: form.get("give") === "yes" }));
  revalidatePath(COMMUNITY.home, "layout");
}

export async function modSetChatMessage(form: FormData) {
  must(await (await db()).rpc("mod_set_chat_message", { p_message: str(form, "message", 40), p_status: str(form, "status", 10) }));
  revalidatePath("/team/community");
}

export async function markChatRead(form: FormData) {
  await (await db()).rpc("mark_chat_read", { p_chat: str(form, "chat", 40) });
  revalidatePath(COMMUNITY.home, "layout");
}

/* ---- Space moderators ---- */

export async function spaceModSetStatus(form: FormData) {
  const reply = str(form, "reply", 40);
  must(
    await (await db()).rpc("space_mod_set_status", {
      p_post: reply ? null : str(form, "post", 40),
      p_reply: reply || null,
      p_status: form.get("status") === "visible" ? "visible" : "removed",
      p_note: str(form, "note", 300),
    }),
  );
  publicChanged();
  revalidatePath(COMMUNITY.home, "layout");
}

export async function setSpacePublic(form: FormData) {
  const space = str(form, "space", 40);
  must(await (await db()).rpc("set_space_public", { p_space: space, p_public: form.get("public") === "yes" }));
  publicChanged();
  revalidatePath(COMMUNITY.home, "layout");
  revalidatePath("/team/community");
}

export async function setSpaceModerator(_: FormState, form: FormData): Promise<FormState> {
  const handle = str(form, "handle", 24);
  const on = form.get("on") !== "no";
  if (!handle) return { error: "Please type their name." };
  const { error } = await (await db()).rpc("set_space_moderator", { p_space: str(form, "space", 40), p_handle: handle, p_on: on });
  if (error) return { error: friendly(error.message) };
  revalidatePath(COMMUNITY.home, "layout");
  return { ok: on ? `${handle} can now help look after this space.` : `${handle} is no longer a moderator.` };
}

/* ---- Delete my account ---- */

export async function deleteMyAccount(_: FormState, form: FormData): Promise<FormState> {
  if (str(form, "confirm", 10) !== "DELETE") return { error: "Please type DELETE in capitals to confirm." };
  const supabase = await db();
  const { error } = await supabase.rpc("delete_my_account", { p_confirm: "DELETE" });
  if (error) return { error: friendly(error.message) };
  publicChanged();
  await supabase.auth.signOut();
  redirect("/?deleted=1");
}

/* ---- Questions ---- */

export async function answerQuestion(form: FormData) {
  must(await (await db()).rpc("answer_question", { p_question: str(form, "question", 40), p_choice: Number(form.get("choice")) }));
  revalidatePath(COMMUNITY.home, "layout");
}

const options = (form: FormData) => form.getAll("option").map((o) => String(o).trim().slice(0, 80)).filter(Boolean);

export async function suggestQuestion(_: FormState, form: FormData): Promise<FormState> {
  const { error } = await (await db()).rpc("suggest_question", {
    p_space: str(form, "space", 40) || null,
    p_question: str(form, "question", 160),
    p_options: options(form),
  });
  if (error) return { error: friendly(error.message) };
  return { ok: "Thank you! The team reads every suggestion. If yours is picked, it’ll be a daily question." };
}

export async function scheduleQuestion(_: FormState, form: FormData): Promise<FormState> {
  const day = str(form, "day", 10);
  const { error } = await (await db()).rpc("schedule_daily_question", {
    p_space: str(form, "space", 40),
    p_question: str(form, "question", 160),
    p_options: options(form),
    p_day: day,
    p_suggestion: str(form, "suggestion", 40) || null,
  });
  if (error) return { error: friendly(error.message) };
  revalidatePath("/team/community");
  revalidatePath(COMMUNITY.home, "layout");
  return { ok: `Scheduled for ${day}. It goes up at 6am New Zealand time.` };
}

export async function declineSuggestion(form: FormData) {
  must(await (await db()).rpc("mod_decline_suggestion", { p_suggestion: str(form, "suggestion", 40) }));
  revalidatePath("/team/community");
}
