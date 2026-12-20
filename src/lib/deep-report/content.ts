import passagesFile from "@/content/deep-report/passages.json";
import areasFile from "@/content/deep-report/areas.json";
import followUpFile from "@/content/deep-report/follow-up.json";
import { DIMENSIONS, QUESTIONS } from "@/lib/mindprint/questions";

export type Side = "left" | "middle" | "right";
export type Passage = { experience: string; tryThis: string; tellOthers: string };
export type Area = {
  name: string;
  intro: string;
  glance: Record<Side, string>;
  familiar?: Partial<Record<"left" | "right", string>>;
};
type PassageSet = { guide: string } & Record<Side, Passage>;

export const PASSAGES = passagesFile.passages as unknown as Record<string, PassageSet>;
export const GUIDE_SECTIONS = passagesFile.guideSections as Record<string, string>;
export const AREAS = areasFile.areas as unknown as Record<string, Area>;
export const FOLLOW_UP = followUpFile;

export const SIDES: Side[] = ["left", "middle", "right"];
export const sideOf = (answer: number): Side => (answer <= 1 ? "left" : answer === 2 ? "middle" : "right");

/** Every piece of wording the team reads before reports go out, in reading order. */
export type ReviewItem =
  | { key: string; kind: "area"; areaId: string; original: Area }
  | { key: string; kind: "passage"; areaId: string; questionId: string; side: Side; original: Passage };

export function reviewItems(): ReviewItem[] {
  const items: ReviewItem[] = [];
  for (const d of DIMENSIONS) {
    if (AREAS[d.id]) items.push({ key: `area.${d.id}`, kind: "area", areaId: d.id, original: AREAS[d.id] });
    for (const q of QUESTIONS.filter((q) => q.dimension === d.id)) {
      for (const side of SIDES) {
        const p = PASSAGES[q.id]?.[side];
        if (p) items.push({ key: `${q.id}.${side}`, kind: "passage", areaId: d.id, questionId: q.id, side, original: p });
      }
    }
  }
  return items;
}

/** What the answer positions mean, for the team's reading page. */
export const SIDE_LABEL: Record<Side, string> = {
  left: "Answers towards the left (0–1)",
  middle: "Answers in the middle (2)",
  right: "Answers towards the right (3–4)",
};
