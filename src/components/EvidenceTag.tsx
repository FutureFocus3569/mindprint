import { EVIDENCE, type EvidenceStatus } from "@/lib/evidence";

export function EvidenceTag({ status, suffix }: { status: EvidenceStatus; suffix?: string }) {
  const e = EVIDENCE[status];
  return (
    <span
      title={e.meaning}
      className="inline-flex items-center gap-1.5 rounded-full bg-lavender-soft px-2.5 py-1 text-[13px] font-medium text-ink-quiet"
    >
      <span aria-hidden="true" className="size-2 rounded-full" style={{ background: e.dot }} />
      {e.label}
      {suffix}
    </span>
  );
}
