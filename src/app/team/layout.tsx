import { Suspense } from "react";
import type { Metadata } from "next";
import { Logo } from "@/components/Logo";
import { Brand } from "@/components/community/Brand";
import { TeamNav } from "@/components/audience/TeamNav";
import { SITE } from "@/lib/site";

const NAME = SITE.mindprint ? "Mindprint" : SITE.name;

export const metadata: Metadata = { title: { default: `Team · ${NAME}`, template: `%s · ${NAME} team` }, robots: { index: false } };

export default function TeamLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${SITE.mindprint ? "" : "overlap-app"} flex min-h-full flex-1 flex-col`}>
      <header className="mx-auto flex w-full max-w-[960px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-5 sm:px-8">
        {SITE.mindprint ? <Logo /> : <span className="inline-flex items-center gap-2 text-xl font-bold"><Brand /> team</span>}
        <Suspense fallback={<span className="min-h-11" />}>
          <TeamNav />
        </Suspense>
      </header>
      <main id="main" className="mx-auto w-full max-w-[960px] flex-1 px-5 pb-16 sm:px-8">{children}</main>
    </div>
  );
}
