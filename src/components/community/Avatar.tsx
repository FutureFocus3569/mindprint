/**
 * A member's picture in the community: the first letter of their username on a
 * plain circle. Members never show photos. (`answers` is accepted and ignored,
 * so it can stand in wherever the Mindprint artwork was used.)
 */
export function Avatar({ name, size = 36 }: { name: string; size?: number; answers?: unknown }) {
  const letter = (name.trim()[0] ?? "?").toUpperCase();
  return (
    <span
      aria-hidden="true"
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-[#dde3e8] font-semibold text-[#1f2933]"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.42) }}
    >
      {letter}
    </span>
  );
}
