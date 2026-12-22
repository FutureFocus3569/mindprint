import type { Metadata } from "next";
import Link from "next/link";
import { CommunityShell } from "@/components/community/Shell";
import { Badge, Flair, PostListItem } from "@/components/community/Parts";
import { ChatRequestForm, Submit } from "@/components/community/Forms";
import { PersonPrint } from "@/components/member/PersonPrint";
import { feed, profileByHandle } from "@/lib/community/data";
import { BADGES, COMMUNITY } from "@/lib/community/config";
import { modAward, setBlock } from "@/app/actions/community";

/** Signed-in pages: render per request rather than streaming a static shell. */
export const instant = false;

export const metadata: Metadata = { title: COMMUNITY.name };

export default function ProfilePage({ params, searchParams }: PageProps<"/member/community/u/[handle]">) {
  return (
    <CommunityShell>
      {async (me, db) => {
        const [{ handle }, sp] = await Promise.all([params, searchParams]);
        const name = decodeURIComponent(handle);
        const p = /^[A-Za-z0-9_-]{3,24}$/.test(name) ? await profileByHandle(db, name) : null;
        if (!p)
          return (
            <div className="flex flex-col items-center gap-3 py-16 text-center">
              <h1 className="font-display text-3xl font-light">We couldn’t find that member</h1>
              <Link href={COMMUNITY.home}>Back to {COMMUNITY.name}</Link>
            </div>
          );
        const mine = p.user_id === me.id;
        const [posts, chat] = await Promise.all([
          feed(db, { sort: "new", authorId: p.user_id, limit: 20 }),
          mine ? null : db.from("chats").select("id, status").or(`requester_id.eq.${p.user_id},recipient_id.eq.${p.user_id}`).maybeSingle(),
        ]);
        const existing = chat?.data as { id: string; status: string } | null | undefined;
        const joined = new Date(p.created_at).toLocaleDateString("en-NZ", { month: "long", year: "numeric" });
        const btn = "inline-flex min-h-11 items-center rounded-full border border-line-strong px-5 text-ink no-underline";
        return (
          <div className="flex max-w-[860px] flex-col gap-8 py-6 md:py-10">
            <section className="flex flex-col items-center gap-3 text-center md:flex-row md:items-center md:gap-6 md:text-left">
              <div className="halo flex size-36 items-center justify-center rounded-full">
                <PersonPrint name={p.handle} answers={p.avatar_answers} size={120} />
              </div>
              <div className="flex flex-col gap-2">
                <h1 className="font-display text-4xl font-light">{p.handle}</h1>
                {p.bio && <p className="text-ink-quiet">{p.bio}</p>}
                <Flair slugs={p.flair} />
                <p className="text-sm text-ink-faint">
                  Here since {joined}
                  {p.helped_count > 0 && <> · <span className="text-ink">Helped {p.helped_count} {p.helped_count === 1 ? "person" : "people"}</span></>}
                </p>
              </div>
            </section>

            {p.badges.length > 0 && (
              <section aria-labelledby="badges-heading" className="flex flex-col gap-3">
                <h2 id="badges-heading" className="text-lg font-medium">Badges</h2>
                <ul className="flex flex-wrap gap-2">
                  {p.badges.map((b) => <li key={b.badge}><Badge id={b.badge} /></li>)}
                </ul>
              </section>
            )}

            {mine ? (
              <div className="flex flex-wrap gap-2">
                <Link href={`${COMMUNITY.home}/settings`} className={btn}>Edit profile</Link>
                <Link href={`${COMMUNITY.home}/saved`} className={btn}>Saved posts</Link>
              </div>
            ) : (
              <section className="flex flex-col gap-3 rounded-3xl border border-line bg-surface p-5">
                {existing?.status === "active" || existing?.status === "requested" ? (
                  <Link href={`${COMMUNITY.home}/chats/${existing.id}`} className="self-start">Open your chat with {p.handle}</Link>
                ) : existing ? (
                  <p className="text-sm text-ink-faint">{p.handle} isn’t taking chat requests from you.</p>
                ) : p.chat_requests === "nobody" ? (
                  <p className="text-sm text-ink-faint">{p.handle} isn’t taking chat requests right now.</p>
                ) : (
                  <details id="say-hi" open={sp.hi === "1"}>
                    <summary className="inline-flex min-h-11 cursor-pointer items-center rounded-full bg-accent-fill px-5 font-medium text-accent-ink">Say hi</summary>
                    <div className="pt-4"><ChatRequestForm handle={p.handle} /></div>
                  </details>
                )}
                <form action={setBlock}>
                  <input type="hidden" name="handle" value={p.handle} />
                  <input type="hidden" name="block" value="yes" />
                  <input type="hidden" name="back" value={COMMUNITY.home} />
                  <Submit className="min-h-11 text-sm text-ink-quiet underline">Block {p.handle}</Submit>
                </form>
              </section>
            )}

            {me.team && !mine && (
              <section className="flex flex-col gap-2 rounded-3xl border border-lavender p-5">
                <h2 className="font-medium">Team: give a badge</h2>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(BADGES).filter(([, b]) => b.given).map(([id, b]) => {
                    const has = p.badges.some((x) => x.badge === id);
                    return (
                      <form key={id} action={modAward}>
                        <input type="hidden" name="member" value={p.user_id} />
                        <input type="hidden" name="badge" value={id} />
                        <input type="hidden" name="give" value={has ? "no" : "yes"} />
                        <Submit className={btn}>{has ? `Remove ${b.name}` : `Give ${b.name}`}</Submit>
                      </form>
                    );
                  })}
                </div>
              </section>
            )}

            <section aria-labelledby="posts-heading" className="flex flex-col gap-4">
              <h2 id="posts-heading" className="text-lg font-medium">Posts</h2>
              {posts.length === 0 ? <p className="text-ink-quiet">No posts yet.</p> : (
                <ul className="flex flex-col gap-4">{posts.map((x) => <li key={x.id}><PostListItem p={x} showSpace /></li>)}</ul>
              )}
            </section>
          </div>
        );
      }}
    </CommunityShell>
  );
}
