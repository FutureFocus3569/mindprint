import { MindprintArt } from "@/components/MindprintArt";
import { generateMindprint } from "@/lib/mindprint/engine";
import { sampleAnswers } from "@/lib/member/sample";

/** A member's Mindprint used as their picture. Members never show photos. */
export function PersonPrint({ name, size = 36 }: { name: string; size?: number }) {
  return (
    <span className="halo inline-flex shrink-0 items-center justify-center rounded-full" style={{ width: size, height: size }}>
      <MindprintArt art={generateMindprint(sampleAnswers(name))} label="" className="h-[92%] w-[92%]" />
    </span>
  );
}
