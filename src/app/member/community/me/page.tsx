import type { Metadata } from "next";
import Link from "next/link";
import { CommunityShell } from "@/components/community/Shell";
import { Avatar } from "@/components/community/Avatar";
import { Badge, Flair, profileHref } from "@/components/community/Parts";
import { InstallApp } from "@/components/community/InstallApp";
import { signOut } from "@/app/actions/account";
import { COMMUNITY } from "@/lib/community/config";

export const metadata: Metadata = { title: "Me" };

/** Everything about you in one place. */
export default function MePage() {
  return (
    <CommunityShell>
      {async (me, db) => {
        const [profile, badges, spaces] = await Promise.all([
          db.from("member_profiles").select("handle, bio, flair, avatar_answers, created_at, helped_count, post_count").eq("user_id", me.id).maybeSingle(),
          db.from("member_badges").select("badge").eq("user_id", me.id).order("awarded_at"),
          db.from("space_members").select("space_id", { count: "exact", head: true }).eq("user_id", me.id),
        ]);
        const p = profile.data as { handle: string; bio: string; flair: string[]; avatar_answers: Record<string, number> | null; created_at: string; helped_count: number; post_count: number } | null;
        const row = "flex min-h-14 items-center justify-between border-b border-line px-4 text-ink no-underline last:border-b-0 hover:bg-[#fffaf5]";
        const stat = "flex flex-col items-center rounded-2xl border border-line bg-white p-3";
        return (
          <div className="flex max-w-[640px] flex-col gap-6 py-6">
            <h1 className="sr-only">Me</h1>
            <div className="flex items-center gap-4">
              <Avatar name={me.handle} answers={p?.avatar_answers ?? me.print} size={64} />
              <div className="flex flex-col gap-1">
                <span className="text-2xl font-bold tracking-tight">{me.handle}</span>
                <span className="text-sm text-ink-faint">Only your username is ever shown to other members.</span>
              </div>
            </div>
            {p?.flair?.length ? <Flair slugs={p.flair} /> : null}
            <div className="grid grid-cols-3 gap-2">
              <div className={stat}><span className="text-xl font-bold">{spaces.count ?? 0}</span><span className="text-xs text-ink-faint">spaces</span></div>
              <div className={stat}><span className="text-xl font-bold">{p?.post_count ?? 0}</span><span className="text-xs text-ink-faint">posts</span></div>
              <div className={stat}><span className="text-xl font-bold">{p?.helped_count ?? 0}</span><span className="text-xs text-ink-faint">helped</span></div>
            </div>
            {(badges.data ?? []).length > 0 && (
              <section aria-labelledby="badges-heading" className="flex flex-col gap-2">
                <h2 id="badges-heading" className="font-semibold">Badges</h2>
                <div className="flex flex-wrap gap-2">{(badges.data as { badge: string }[]).map((b) => <Badge key={b.badge} id={b.badge} />)}</div>
              </section>
            )}
            <nav aria-label="Your things" className="flex flex-col overflow-hidden rounded-2xl border border-line bg-white">
              <Link href={profileHref(me.handle)} className={row}>Your profile <span aria-hidden="true">›</span></Link>
              <Link href={`${COMMUNITY.home}/saved`} className={row}>Saved posts <span aria-hidden="true">›</span></Link>
              <Link href={`${COMMUNITY.home}/notifications`} className={row}>Notifications <span aria-hidden="true">›</span></Link>
              <Link href={`${COMMUNITY.home}/settings`} className={row}>Profile, privacy, blocks and guidelines <span aria-hidden="true">›</span></Link>
              {COMMUNITY.dailyQuestions && <Link href={`${COMMUNITY.home}/suggest`} className={row}>Suggest a question <span aria-hidden="true">›</span></Link>}
              {me.team && <Link href="/team/community" className={row}>Team: community <span aria-hidden="true">›</span></Link>}
              {me.team && <Link href="/team/audience" className={row}>Team: audience <span aria-hidden="true">›</span></Link>}
              {me.team && <Link href="/team/ads" className={row}>Team: ads <span aria-hidden="true">›</span></Link>}
            </nav>
            <InstallApp />
            <p className="text-sm text-ink-faint">
              In a crisis? This is a peer community. Free, confidential helplines: <a href="https://findahelpline.com" target="_blank" rel="noopener noreferrer">findahelpline.com</a>
            </p>
            <form action={signOut}>
              <button type="submit" className="min-h-11 text-sm text-ink-quiet underline">Sign out</button>
            </form>
          </div>
        );
      }}
    </CommunityShell>
  );
}
