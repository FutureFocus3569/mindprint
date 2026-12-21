import type { Metadata } from "next";
import { CommunityShell } from "@/components/community/Shell";
import { PostListItem } from "@/components/community/Parts";
import { feed, savedPostIds } from "@/lib/community/data";

export const metadata: Metadata = { title: "Saved posts" };

export default function SavedPage() {
  return (
    <CommunityShell>
      {async (me, db) => {
        const ids = await savedPostIds(db, me.id);
        const posts = ids.length ? await feed(db, { sort: "new", ids, limit: 100 }) : [];
        return (
          <div className="flex max-w-[760px] flex-col gap-5 py-6 md:py-10">
            <h1 className="font-display text-4xl font-light">Saved posts</h1>
            <p className="text-sm text-ink-faint">Only you can see what you’ve saved.</p>
            {posts.length === 0 ? (
              <p className="rounded-3xl border border-line bg-surface p-6 text-ink-quiet">Nothing saved yet. Tap the bookmark on any post to keep it here.</p>
            ) : (
              <ul className="flex flex-col gap-4">{posts.map((p) => <li key={p.id}><PostListItem p={p} showSpace /></li>)}</ul>
            )}
          </div>
        );
      }}
    </CommunityShell>
  );
}
