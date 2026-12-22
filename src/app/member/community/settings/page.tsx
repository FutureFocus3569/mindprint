import type { Metadata } from "next";
import Link from "next/link";
import { CommunityShell } from "@/components/community/Shell";
import { DeleteAccountForm, JoinForm, ProfileForm, Submit } from "@/components/community/Forms";
import { myBlocks } from "@/lib/community/data";
import { setBlock } from "@/app/actions/community";
import { InstallApp } from "@/components/community/InstallApp";
import { COMMUNITY } from "@/lib/community/config";

export const metadata: Metadata = { title: `${COMMUNITY.name} settings` };

export default function SettingsPage() {
  return (
    <CommunityShell>
      {async (me, db) => {
        const [blocked, profile, print] = await Promise.all([
          myBlocks(db, me.id),
          db.from("community_members").select("bio, flair, avatar_answers, chat_requests").eq("user_id", me.id).single(),
          db.from("mindprints").select("user_id").eq("user_id", me.id).maybeSingle(),
        ]);
        const pr = profile.data as { bio: string; flair: string[]; avatar_answers: unknown; chat_requests: string };
        return (
          <div className="flex max-w-[640px] flex-col gap-8 py-6 md:py-10">
            <Link href={COMMUNITY.home} className="text-sm text-ink-faint">‹ {COMMUNITY.name}</Link>
            <h1 className="font-display text-4xl font-light">Your profile and settings</h1>
            <section aria-labelledby="profile-heading" className="flex flex-col gap-3">
              <h2 id="profile-heading" className="text-xl font-medium">Profile</h2>
              <p className="text-sm text-ink-faint">Other members see your name, this profile, your badges and your posts. Never your email or real name.</p>
              <ProfileForm bio={pr.bio} flair={pr.flair} usesPrint={Boolean(pr.avatar_answers)} hasPrint={Boolean(print.data)} chat={pr.chat_requests} />
            </section>
            <InstallApp />
            <section aria-labelledby="blocked-heading" className="flex flex-col gap-3">
              <h2 id="blocked-heading" className="text-xl font-medium">People you’ve blocked</h2>
              {blocked.length === 0 ? (
                <p className="text-ink-quiet">Nobody. You can block someone from the ··· menu on any post or reply.</p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {blocked.map((h) => (
                    <li key={h} className="flex items-center justify-between rounded-2xl border border-line bg-surface px-4 py-2">
                      {h}
                      <form action={setBlock}>
                        <input type="hidden" name="handle" value={h} />
                        <input type="hidden" name="block" value="no" />
                        <input type="hidden" name="back" value={`${COMMUNITY.home}/settings`} />
                        <Submit className="min-h-11 text-sm underline">Unblock</Submit>
                      </form>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <section aria-labelledby="name-heading" className="flex flex-col gap-3">
              <h2 id="name-heading" className="text-xl font-medium">Change your name, or read the guidelines again</h2>
              <JoinForm suggestion={me.handle} back={`${COMMUNITY.home}/settings`} />
            </section>
            <section aria-labelledby="delete-heading" className="flex flex-col gap-3 border-t border-line pt-6">
              <h2 id="delete-heading" className="text-xl font-medium">Delete your account</h2>
              <DeleteAccountForm />
            </section>
          </div>
        );
      }}
    </CommunityShell>
  );
}
