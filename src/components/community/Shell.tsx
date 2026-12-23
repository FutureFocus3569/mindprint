import { Suspense } from "react";
import { unread, viewer, type Viewer } from "@/lib/community/data";
import { CommunityBar, Gate } from "./Parts";
import { CommunityNav } from "./Nav";
import { JoinForm } from "./Forms";
import { COMMUNITY } from "@/lib/community/config";

type Member = Extract<Viewer, { state: "member" }>;
type DB = NonNullable<Awaited<ReturnType<typeof viewer>>["db"]>;

/** Loads who's looking, shows the right gate, and renders the page only for members. */
export function CommunityShell({ children }: { children: (m: Member, db: DB) => Promise<React.ReactNode> }) {
  return (
    <Suspense fallback={<Skeleton />}>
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
          <p className="text-ink-quiet">{COMMUNITY.tagline} Ask questions, share what’s working and find parents going through the same stage as you.</p>
        </div>
        <JoinForm suggestion="" />
      </div>
    );
  if (v.state !== "member" || !db) return <Gate v={v as Exclude<Viewer, { state: "member" | "needs-handle" }>} />;
  const [news, page] = await Promise.all([unread(db, v.id), children(v, db)]);
  return (
    <div className="flex gap-10 md:pt-6">
      <CommunityNav chatsDot={news.chats} />
      <div className="min-w-0 flex-1 pb-20 md:pb-0">
        <CommunityBar unread={news} />
        {v.team && !v.open && (
          <p className="mt-4 rounded-2xl border border-lavender bg-lavender-soft px-4 py-2 text-center text-sm">
            Only the team can see {COMMUNITY.name} right now. Open it to members from <a href="/team/community">Team: community</a>.
          </p>
        )}
        {page}
      </div>
    </div>
  );
}

/** Calm placeholder shapes while a page loads, instead of a "Loading…" line. */
function Skeleton() {
  const bar = "animate-pulse rounded-full bg-[var(--line)] motion-reduce:animate-none";
  return (
    <div aria-busy="true" aria-label="Loading" className="flex max-w-[760px] flex-col gap-4 py-8">
      <div className={`${bar} h-9 w-56`} />
      <div className={`${bar} h-4 w-80 max-w-full`} />
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex flex-col gap-3 rounded-3xl border border-line bg-surface p-6">
          <div className="flex items-center gap-2"><div className={`${bar} size-7`} /><div className={`${bar} h-3 w-32`} /></div>
          <div className={`${bar} h-5 w-3/4`} />
          <div className={`${bar} h-3 w-full`} />
          <div className={`${bar} h-3 w-2/3`} />
        </div>
      ))}
    </div>
  );
}
