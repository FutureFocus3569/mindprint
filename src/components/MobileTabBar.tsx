"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/", label: "Home", icon: <path d="M3 11l9-7 9 7v9H3z" /> },
  { href: "/library", label: "Library", icon: <path d="M4 5h6v14H4zM14 5h6v14h-6z" /> },
  { href: "/mindprint", label: "My Mindprint", icon: <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r="1" /></> },
  { href: "/circle", label: "Circle", icon: <><circle cx="9" cy="9" r="3" /><circle cx="16" cy="10" r="2.5" /><path d="M3 19c1-3 3.5-4.5 6-4.5s5 1.5 6 4.5M14 15c2.5 0 5 1 6 4" /></> },
];

export function MobileTabBar() {
  const path = usePathname();
  return (
    <nav aria-label="App" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-line bg-surface-solid pb-[max(10px,env(safe-area-inset-bottom))] pt-2 md:hidden">
      {TABS.map((t) => {
        const on = t.href === "/" ? path === "/" : path.startsWith(t.href);
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={on ? "page" : undefined}
            className={`flex min-h-11 flex-col items-center gap-1 text-[11.5px] no-underline ${on ? "font-semibold text-lavender" : "text-ink-quiet"}`}
          >
            <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">{t.icon}</svg>
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
