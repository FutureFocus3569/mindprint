import Link from "next/link";
import { Logo } from "./Logo";
import { ComfortButton } from "./ComfortPanel";

const NAV = [
  { href: "/library", label: "Library" },
  { href: "/#how", label: "How it works" },
  { href: "/circle", label: "Circle" },
];

export function SiteHeader() {
  return (
    <header className="mx-auto flex w-full max-w-[1240px] items-center justify-between justify-between gap-4 px-6 py-6 sm:px-8">
      <Logo />
      <nav aria-label="Main" className="flex items-center gap-x-3 text-[15px] md:gap-x-7">
        {NAV.map((n) => (
          <Link key={n.href} href={n.href} className="hidden text-ink no-underline hover:text-lavender md:inline">
            {n.label}
          </Link>
        ))}
        <ComfortButton />
        <Link href="/signin" className="text-ink no-underline hover:text-lavender">
          Sign in
        </Link>
        <Link
          href="/mindprint"
          className="hidden min-h-11 items-center rounded-full bg-accent-fill px-5 font-medium text-accent-ink no-underline md:inline-flex"
        >
          My Mindprint
        </Link>
      </nav>
    </header>
  );
}
