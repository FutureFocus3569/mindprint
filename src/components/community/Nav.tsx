"use client";

import Link from "next/link";
import { Brand } from "@/components/community/Brand";
import { usePathname } from "next/navigation";
import { COMMUNITY } from "@/lib/community/config";
import { Icon } from "./Icons";

const H = COMMUNITY.home;
const TABS = [
  { href: H, label: "Home", icon: "today", match: (p: string) => p === H || p.startsWith(`${H}/q/`) || p.startsWith(`${H}/suggest`) },
  { href: `${H}/spaces`, label: "Spaces", icon: "spaces", match: (p: string) => /\/(spaces|s\/|post\/|new-space|search)/.test(p.slice(H.length)) },
  { href: `${H}/chats`, label: "Chats", icon: "chat", match: (p: string) => p.startsWith(`${H}/chats`) },
  { href: `${H}/me`, label: "Me", icon: "me", match: (p: string) => /\/(me|u\/|settings|saved|notifications)/.test(p.slice(H.length)) },
] as const;

/** Four buttons, the same on every screen: a sidebar on wide screens, a bar along the bottom on phones. */
export function CommunityNav({ chatsDot }: { chatsDot: boolean }) {
  const path = usePathname();
  const dot = <span className="absolute right-[calc(50%-18px)] top-1.5 size-2.5 rounded-full bg-[var(--lavender)] ring-2 ring-white md:static md:ml-auto md:ring-0" aria-hidden="true" />;
  return (
    <>
      <nav aria-label={COMMUNITY.name} className="sticky top-6 hidden w-[220px] shrink-0 flex-col gap-1 self-start md:flex">
        <Link href={H} className="mb-4 px-3 text-xl font-bold tracking-tight text-ink no-underline"><Brand size={30} /></Link>
        {TABS.map((t) => {
          const on = t.match(path);
          return (
            <Link
              key={t.href}
              href={t.href}
              aria-current={on ? "page" : undefined}
              className={`relative flex min-h-12 items-center gap-3 rounded-xl px-3 no-underline ${on ? "bg-lavender-soft font-semibold text-iris" : "text-ink-quiet hover:bg-white hover:text-ink"}`}
            >
              <Icon name={t.icon} />
              {t.label}
              {t.label === "Chats" && chatsDot && dot}
              {t.label === "Chats" && chatsDot && <span className="sr-only">, something new</span>}
            </Link>
          );
        })}
        <Link href={`${H}/new-space`} className="mt-4 inline-flex min-h-11 items-center justify-center rounded-full border border-line-strong px-4 text-sm text-ink no-underline hover:bg-white">
          Start a {COMMUNITY.space}
        </Link>
      </nav>
      <nav aria-label={COMMUNITY.name} className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-line bg-white pb-[max(8px,env(safe-area-inset-bottom))] pt-1.5 md:hidden">
        {TABS.map((t) => {
          const on = t.match(path);
          return (
            <Link
              key={t.href}
              href={t.href}
              aria-current={on ? "page" : undefined}
              className={`relative flex min-h-12 flex-col items-center justify-center gap-0.5 text-xs no-underline ${on ? "font-semibold text-iris" : "text-ink-faint"}`}
            >
              <Icon name={t.icon} />
              {t.label}
              {t.label === "Chats" && chatsDot && dot}
              {t.label === "Chats" && chatsDot && <span className="sr-only">, something new</span>}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
