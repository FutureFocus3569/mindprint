import type { Metadata } from "next";
import Link from "next/link";
import { MemberHeader, MemberTabBar, OutsideCommunity } from "@/components/member/MemberNav";
import { MemberBannerText } from "@/components/account/MemberBits";

export const metadata: Metadata = {
  title: { default: "Today · Mindprint", template: "%s · Mindprint" },
  robots: { index: false },
};

export default function MemberLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-full flex-1 flex-col pb-24 md:pb-10">
      <OutsideCommunity>
        <p className="border-b border-line bg-lavender-soft px-6 py-2 text-center text-[13px] text-ink-quiet">
          <MemberBannerText />
          <Link href="/">Back to the site</Link>
        </p>
      </OutsideCommunity>
      <MemberHeader />
      <main id="main" className="mx-auto w-full max-w-[1240px] flex-1 px-5 sm:px-8">
        {children}
      </main>
      <MemberTabBar />
    </div>
  );
}
