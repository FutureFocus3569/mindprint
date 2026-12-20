import type { Metadata } from "next";
import { Suspense } from "react";
import { LibraryBrowser } from "@/components/LibraryBrowser";

export const metadata: Metadata = { title: "Library of minds" };

export default function LibraryPage() {
  return (
    <main className="mx-auto flex max-w-[1240px] flex-col gap-10 px-6 pb-28 pt-6 sm:px-8">
      <div className="flex max-w-[760px] flex-col gap-4">
        <h1 className="font-display text-5xl font-light sm:text-6xl">The library of minds</h1>
        <p className="text-lg leading-relaxed text-ink-quiet">
          Each page explains a way minds can differ, links to its evidence, and says clearly whether it is a diagnosis, a
          research concept or an everyday variation.
        </p>
      </div>
      <Suspense>
        <LibraryBrowser />
      </Suspense>
    </main>
  );
}
