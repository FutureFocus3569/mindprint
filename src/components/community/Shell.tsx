import { Suspense } from "react";
import { viewer, type Viewer } from "@/lib/community/data";
import { Gate } from "./Parts";
import { JoinForm } from "./Forms";
import { COMMUNITY } from "@/lib/community/config";

type Member = Extract<Viewer, { state: "member" }>;
type DB = NonNullable<Awaited<ReturnType<typeof viewer>>["db"]>;

/** Loads who's looking, shows the right gate, and renders the page only for members. */
export function CommunityShell({ children }: { children: (m: Member, db: DB) => Promise<React.ReactNode> }) {
  return (
    <Suspense fallback={<p className="py-10 text-ink-quiet">Loading…</p>}>
      <Inner>{children}</Inner>
    </Suspense>
  );
}

async function Inner({ children }: { children: (m: Member, db: DB) => Promise<React.ReactNode> }) {
  const { v, db } = await viewer();
  if (v.state === "needs-handle")
    return (
      <div className="mx-auto flex max-w-[640px] flex-col gap-6 py-8 md:py-12">
        <div className="flex flex-col gap-2">
          <h1 className="font-display text-4xl font-light">Join {COMMUNITY.name}</h1>
          <p className="text-ink-quiet">{COMMUNITY.tagline} Talk about the quirks and experiences you share, and find out you’re not the only one.</p>
        </div>
        <JoinForm suggestion="" />
      </div>
    );
  if (v.state !== "member" || !db) return <Gate v={v as Exclude<Viewer, { state: "member" }>} />;
  return (
    <>
      {v.team && !v.open && (
        <p className="mt-4 rounded-2xl border border-lavender bg-lavender-soft px-4 py-2 text-center text-sm">
          Only the team can see {COMMUNITY.name} right now. Open it to members from <a href="/team/community">Team: community</a>.
        </p>
      )}
      {await children(v, db)}
    </>
  );
}
