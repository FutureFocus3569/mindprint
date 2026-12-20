import type { Metadata } from "next";
import Link from "next/link";
import { MemberHeader, MemberTabBar } from "@/components/member/MemberNav";

export const metadata: Metadata = {
  title: { default: "Today · Mindprint", template: "%s · Mindprint" },
  robots: { index: false },
};

export default function MemberLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-full flex-1 flex-col pb-24 md:pb-10">
      <p className="border-b border-line bg-lavender-soft px-6 py-2 text-center text-[13px] text-ink-quiet">
        Preview with sample members. Accounts aren’t switched on yet, so nothing here is sent or saved.{" "}
        <Link href="/">Back to the site</Link>
      </p>
      <MemberHeader />
      <main id="main" className="mx-auto w-full max-w-[1240px] flex-1 px-5 sm:px-8">
        {children}
      </main>
      <MemberTabBar />
    </div>
  );
}
