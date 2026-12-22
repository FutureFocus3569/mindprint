"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/Logo";
import { ComfortButton } from "@/components/ComfortPanel";
import { COMMUNITY } from "@/lib/community/config";

const TABS = [
  { href: "/member", label: "Today", icon: <path d="M3 11l9-7 9 7v9H3z" /> },
  { href: COMMUNITY.home, label: COMMUNITY.tab, icon: <path d="M2 12c2.5-4 5-4 7.5 0s5 4 7.5 0 3.5-3 5-1" /> },
  {
    href: "/member/twins",
    label: "Mind Twins",
    icon: <><circle cx="8.5" cy="10" r="3.5" /><circle cx="15.5" cy="10" r="3.5" /><path d="M3 20c1-3 3-4.5 5.5-4.5M21 20c-1-3-3-4.5-5.5-4.5" /></>,
  },
  { href: "/member/me", label: "Me", icon: <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r="1" /></> },
];

function isOn(path: string, href: string) {
  if (href === COMMUNITY.home && path.startsWith("/member/wavelengths")) return true;
  return href === "/member" ? path === "/member" : path.startsWith(href);
}

/** The community is its own app with its own navigation. */
export const inCommunity = (path: string) => path.startsWith(COMMUNITY.home);

export function MemberHeader() {
  const path = usePathname();
  if (inCommunity(path)) return null;
  return (
    <header className="mx-auto flex w-full max-w-[1240px] items-center justify-between gap-4 px-6 py-5 sm:px-8">
      <Logo />
      <nav aria-label="Member" className="hidden items-center gap-7 text-[15px] md:flex">
        {TABS.map((t) => {
          const on = isOn(path, t.href);
          return (
            <Link key={t.href} href={t.href} aria-current={on ? "page" : undefined} className={`no-underline ${on ? "font-medium text-iris" : "text-ink-quiet hover:text-ink"}`}>
              {t.label}
            </Link>
          );
        })}
      </nav>
      <ComfortButton />
    </header>
  );
}

export function MemberTabBar() {
  const path = usePathname();
  if (inCommunity(path)) return null;
  return (
    <nav aria-label="Member" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-line bg-surface-solid pb-[max(10px,env(safe-area-inset-bottom))] pt-2 md:hidden">
      {TABS.map((t) => {
        const on = isOn(path, t.href);
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={on ? "page" : undefined}
            className={`flex min-h-11 flex-col items-center gap-1 text-[11.5px] no-underline ${on ? "font-semibold text-iris" : "text-ink-quiet"}`}
          >
            <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">{t.icon}</svg>
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Hides the member area's banner inside the community app. */
export function OutsideCommunity({ children }: { children: React.ReactNode }) {
  return inCommunity(usePathname()) ? null : <>{children}</>;
}
