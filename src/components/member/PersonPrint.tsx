import { MindprintArt } from "@/components/MindprintArt";
import { generateMindprint, type Answers } from "@/lib/mindprint/engine";
import { sampleAnswers } from "@/lib/member/sample";

/**
 * A member's picture. Members never show photos: it's their own Mindprint if they
 * chose to use it, otherwise an artwork drawn from their community name.
 */
export function PersonPrint({ name, size = 36, answers }: { name: string; size?: number; answers?: Answers | null }) {
  return (
    <span className="halo inline-flex shrink-0 items-center justify-center rounded-full" style={{ width: size, height: size }}>
      <MindprintArt art={generateMindprint(answers ?? sampleAnswers(name))} label="" className="h-[92%] w-[92%]" />
    </span>
  );
}
