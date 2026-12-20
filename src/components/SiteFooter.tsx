import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-[1240px] flex-wrap justify-between gap-6 px-6 pb-14 pt-10 text-sm text-ink-faint sm:px-8">
        <span>Mindprint is for adults 18 and over. It does not diagnose or treat any condition.</span>
        <span>
          Need to talk? Free call or text <strong className="text-ink">1737</strong>, any time.
        </span>
        <span className="flex gap-5">
          <Link href="/privacy">Privacy</Link>
          <Link href="/library">Library</Link>
        </span>
      </div>
    </footer>
  );
}
