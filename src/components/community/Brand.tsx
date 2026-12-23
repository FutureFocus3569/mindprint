import { COMMUNITY } from "@/lib/community/config";

/** The Wevven mark beside the community's name. The name stays text, so a rename is one line in config. */
export function Brand({ size = 28 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2">
      {/* eslint-disable-next-line @next/next/no-img-element -- a tiny static SVG */}
      <img src="/brand/symbol.svg" alt="" width={size} height={size} className="shrink-0" />
      <span>{COMMUNITY.name}</span>
    </span>
  );
}
