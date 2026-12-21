import type { Metadata } from "next";
import Link from "next/link";
import { CommunityShell } from "@/components/community/Shell";
import { JoinForm, Submit } from "@/components/community/Forms";
import { myBlocks } from "@/lib/community/data";
import { setBlock } from "@/app/actions/community";
import { COMMUNITY } from "@/lib/community/config";

export const metadata: Metadata = { title: `${COMMUNITY.name} settings` };

export default function SettingsPage() {
  return (
    <CommunityShell>
      {async (me, db) => {
        const blocked = await myBlocks(db, me.id);
        return (
          <div className="flex max-w-[640px] flex-col gap-8 py-6 md:py-10">
            <Link href={COMMUNITY.home} className="text-sm text-ink-faint">‹ {COMMUNITY.name}</Link>
            <h1 className="font-display text-4xl font-light">Your name, blocks and guidelines</h1>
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
          </div>
        );
      }}
    </CommunityShell>
  );
}
