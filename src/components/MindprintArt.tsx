import { useId } from "react";
import { MINDPRINT_VIEWBOX, type MindprintArt as Art } from "@/lib/mindprint/engine";

export function MindprintArt({ art, label, className }: { art: Art; label: string; className?: string }) {
  const id = useId().replace(/:/g, "");
  const dirs = [
    { x1: 0, y1: 0, x2: 1, y2: 1 },
    { x1: 1, y1: 0, x2: 0, y2: 1 },
    { x1: 0, y1: 1, x2: 1, y2: 0 },
  ];
  return (
    <svg viewBox={MINDPRINT_VIEWBOX} role="img" aria-label={label} className={className} xmlns="http://www.w3.org/2000/svg">
      <defs>
        {art.palette.map((stops, i) => (
          <linearGradient key={i} id={`${id}g${i}`} {...dirs[i]}>
            <stop offset="0" stopColor={stops[0]} />
            <stop offset="0.55" stopColor={stops[1]} />
            <stop offset="1" stopColor={stops[2]} />
          </linearGradient>
        ))}
      </defs>
      {art.rings.map((r, i) => (
        <path key={i} d={r.d} fill="none" stroke={`url(#${id}g${r.gradient})`} strokeWidth={r.width} strokeOpacity={r.opacity} strokeLinecap="round" />
      ))}
      {art.dots.map((d, i) => (
        <circle key={i} cx={d.x.toFixed(1)} cy={d.y.toFixed(1)} r={d.r} fill={`url(#${id}g${d.gradient})`} />
      ))}
    </svg>
  );
}
