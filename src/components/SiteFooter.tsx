import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-[1240px] flex-wrap justify-between gap-6 px-6 pb-14 pt-10 text-sm text-ink-faint sm:px-8">
        <span className="flex flex-col gap-1">
          <span className="font-display text-base text-ink">Made by curious people, not clinicians.</span>
          <span>Mindprint is for adults 18 and over. It does not diagnose or treat any condition.</span>
        </span>
        <span>
          Need to talk now?{" "}
          <a href="https://findahelpline.com" target="_blank" rel="noopener noreferrer">
            Find free support where you live
          </a>
          .
        </span>
        <span className="flex gap-5">
          <Link href="/privacy">Privacy</Link>
          <Link href="/library">Library</Link>
          <a href="https://www.instagram.com/mindprint.world/" target="_blank" rel="noopener noreferrer">
            Instagram
          </a>
        </span>
      </div>
    </footer>
  );
}
