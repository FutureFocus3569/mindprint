import type { Metadata } from "next";
import Link from "next/link";
import { CommunityShell } from "@/components/community/Shell";
import { PostListItem } from "@/components/community/Parts";
import { Icon } from "@/components/community/Icons";
import { allSpaces, feed } from "@/lib/community/data";
import { COMMUNITY } from "@/lib/community/config";

export const metadata: Metadata = { title: "Search" };

export default function SearchPage({ searchParams }: PageProps<"/member/community/search">) {
  return (
    <CommunityShell>
      {async (me, db) => {
        const { q } = await searchParams;
        const query = typeof q === "string" ? q.trim().slice(0, 100) : "";
        const [posts, spaces] = query
          ? await Promise.all([feed(db, { sort: "new", search: query, limit: 40 }), allSpaces(db, me.id)])
          : [[], []];
        const words = query.toLowerCase();
        const matchingSpaces = spaces.filter((s) => `${s.name} ${s.about}`.toLowerCase().includes(words));
        return (
          <div className="flex max-w-[760px] flex-col gap-5 py-6 md:py-10">
            <h1 className="font-display text-4xl font-light">Search</h1>
            <form role="search" className="flex gap-2">
              <label htmlFor="q" className="sr-only">Search posts and spaces</label>
              <span className="flex min-h-12 flex-1 items-center gap-2 rounded-full border border-line-strong px-4">
                <Icon name="search" className="text-ink-faint" />
                <input id="q" name="q" type="search" defaultValue={query} autoFocus={!query} placeholder="Try “supermarket” or “faces”" className="w-full bg-transparent text-ink outline-none placeholder:text-ink-faint" />
              </span>
              <button className="min-h-12 rounded-full bg-accent-fill px-5 font-medium text-accent-ink">Search</button>
            </form>
            {query && (
              <>
                {matchingSpaces.length > 0 && (
                  <section aria-labelledby="sp-h" className="flex flex-col gap-2">
                    <h2 id="sp-h" className="font-medium">{COMMUNITY.spaces[0].toUpperCase() + COMMUNITY.spaces.slice(1)}</h2>
                    <ul className="flex flex-wrap gap-2">
                      {matchingSpaces.map((s) => (
                        <li key={s.id}><Link href={`${COMMUNITY.home}/s/${s.slug}`} className="inline-flex min-h-11 items-center rounded-full border border-line-strong px-4 text-ink no-underline">{s.name}</Link></li>
                      ))}
                    </ul>
                  </section>
                )}
                <section aria-labelledby="po-h" className="flex flex-col gap-3">
                  <h2 id="po-h" className="font-medium">{posts.length === 0 ? `No posts match “${query}”` : `Posts matching “${query}”`}</h2>
                  <ul className="flex flex-col gap-4">{posts.map((p) => <li key={p.id}><PostListItem p={p} showSpace /></li>)}</ul>
                </section>
              </>
            )}
          </div>
        );
      }}
    </CommunityShell>
  );
}
