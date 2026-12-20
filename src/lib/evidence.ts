export type EvidenceStatus =
  | "clinical"
  | "research"
  | "emerging"
  | "community"
  | "everyday";

export const EVIDENCE: Record<
  EvidenceStatus,
  { label: string; meaning: string; dot: string }
> = {
  clinical: {
    label: "Clinical diagnosis",
    meaning: "Defined in diagnostic manuals and assessed by clinicians.",
    dot: "var(--ink)",
  },
  research: {
    label: "Research concept",
    meaning: "Well studied, but not a diagnosis.",
    dot: "#5e9bff",
  },
  emerging: {
    label: "Emerging research",
    meaning: "Recently named, evidence still building.",
    dot: "#c58ae8",
  },
  community: {
    label: "Community-developed idea",
    meaning: "Grew from neurodivergent thinkers and lived experience.",
    dot: "#e0a458",
  },
  everyday: {
    label: "Everyday variation",
    meaning: "Ways of thinking everyone has in different amounts.",
    dot: "#9aa0ae",
  },
};

export const EVIDENCE_ORDER: EvidenceStatus[] = [
  "clinical",
  "research",
  "emerging",
  "community",
  "everyday",
];
