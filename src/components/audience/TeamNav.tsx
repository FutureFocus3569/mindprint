"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { COMMUNITY } from "@/lib/community/config";

const TABS = [
  { href: "/team/community", label: "Moderation" },
  { href: "/team/audience", label: "Audience" },
  { href: "/team/ads", label: "Ads" },
  { href: COMMUNITY.home, label: "Back to the app" },
];

export function TeamNav() {
  const path = usePathname();
  return (
    <nav aria-label="Team" className="flex flex-wrap gap-x-5">
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} aria-current={path === t.href ? "page" : undefined} className={`inline-flex min-h-11 items-center border-b-2 text-[15px] no-underline ${path === t.href ? "border-ink font-bold text-ink" : "border-transparent text-ink-quiet hover:text-ink"}`}>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
