import type { Metadata } from "next";
import { Logo } from "@/components/Logo";

export const metadata: Metadata = { title: { default: "Team · Mindprint", template: "%s · Mindprint team" }, robots: { index: false } };

export default function TeamLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="mx-auto flex w-full max-w-[960px] items-center justify-between px-5 py-5 sm:px-8">
        <Logo />
        <span className="text-sm text-ink-faint">Mindprint team</span>
      </header>
      <main id="main" className="mx-auto w-full max-w-[960px] flex-1 px-5 pb-16 sm:px-8">{children}</main>
    </div>
  );
}
