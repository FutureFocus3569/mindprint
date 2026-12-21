import type { Metadata } from "next";
import Link from "next/link";
import { CommunityShell } from "@/components/community/Shell";
import { EditPostForm } from "@/components/community/Forms";
import { postWithReplies } from "@/lib/community/data";
import { COMMUNITY } from "@/lib/community/config";

/** Signed-in pages: render per request rather than streaming a static shell. */
export const instant = false;

export const metadata: Metadata = { title: "Edit post" };

export default function EditPage({ params }: PageProps<"/member/community/post/[id]/edit">) {
  return (
    <CommunityShell>
      {async (me, db) => {
        const { id } = await params;
        const { post } = /^[0-9a-f-]{36}$/.test(id) ? await postWithReplies(db, id) : { post: null };
        if (!post || post.author_id !== me.id || !["visible", "held"].includes(post.status))
          return <p className="py-16 text-center text-ink-quiet">You can only edit your own posts. <Link href={COMMUNITY.home}>Back</Link></p>;
        return (
          <div className="flex max-w-[640px] flex-col gap-5 py-6 md:py-10">
            <Link href={`${COMMUNITY.home}/post/${post.id}`} className="text-sm text-ink-faint">‹ Back to the post</Link>
            <h1 className="font-display text-3xl font-light">Edit your post</h1>
            <EditPostForm post={post} />
          </div>
        );
      }}
    </CommunityShell>
  );
}
