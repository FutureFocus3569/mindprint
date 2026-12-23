import type { Metadata } from "next";
import Link from "next/link";
import { CommunityShell } from "@/components/community/Shell";
import { Audience, HealthNote, PostFull, ReplyTree } from "@/components/community/Parts";
import { QuestionCard } from "@/components/community/Question";
import { ReplyForm } from "@/components/community/Forms";
import { postWithReplies, questionForPost, questionResults, readableByAnyone, spaceBySlug } from "@/lib/community/data";
import { COMMUNITY, WISHES } from "@/lib/community/config";

/** Signed-in pages: render per request rather than streaming a static shell. */
export const instant = false;

export const metadata: Metadata = { title: COMMUNITY.name };

export default function PostPage({ params }: PageProps<"/member/community/post/[id]">) {
  return (
    <CommunityShell>
      {async (me, db) => {
        const { id } = await params;
        const { post, replies } = /^[0-9a-f-]{36}$/.test(id) ? await postWithReplies(db, id) : { post: null, replies: [] };
        if (!post)
          return (
            <div className="flex flex-col items-center gap-3 py-16 text-center">
              <h1 className="font-display text-3xl font-light">This post isn’t here</h1>
              <p className="text-ink-quiet">It may have been deleted, or it’s from someone you’ve blocked.</p>
              <Link href={COMMUNITY.home}>Back to {COMMUNITY.name}</Link>
            </div>
          );
        const [{ data: mod }, question, space] = await Promise.all([
          db.rpc("can_moderate_space", { p_space: post.space_id }),
          questionForPost(db, post.id),
          spaceBySlug(db, post.space_slug),
        ]);
        const open = space ? readableByAnyone(space, post) : false;
        const results = question && question.my_choice !== null ? await questionResults(db, question.id) : null;
        const listenOnly = post.wish === "just-listen" && post.author_id !== me.id;
        const replyWord = WISHES.find((w) => w.value === post.wish)?.reply || "Reply";
        return (
          <div className="flex max-w-[760px] flex-col gap-5 py-6 md:py-10">
            <Link href={`${COMMUNITY.home}/s/${post.space_slug}`} className="text-sm text-ink-faint">‹ {post.space_name}</Link>
            <PostFull p={post} me={me.id} team={me.team} mod={Boolean(mod)} />
            {post.status === "visible" && <Audience open={open} link={`/s/${post.space_slug}/${post.id}`} />}
            <HealthNote />
            {question && post.status === "visible" && <QuestionCard q={question} results={results} onPost label={question.kind === "daily" ? "Daily question" : "Poll"} />}
            <section aria-labelledby="replies-heading" className="flex flex-col gap-4">
              <h2 id="replies-heading" className="font-medium">
                {post.reply_count === 0 ? "No replies yet" : `${post.reply_count} ${post.reply_count === 1 ? "reply" : "replies"}`}
              </h2>
              {post.status === "visible" &&
                (listenOnly ? (
                  <p className="rounded-2xl bg-lavender-soft p-4 text-sm">{post.author} asked people to just listen. You can send care above to let them know you’re here.</p>
                ) : (
                  <ReplyForm postId={post.id} label={`${replyWord} to ${post.author}`} publicNote={open} />
                ))}
              <ReplyTree replies={replies} post={post} me={me.id} mod={Boolean(mod) && !me.team} publicNote={open} />
            </section>
          </div>
        );
      }}
    </CommunityShell>
  );
}
