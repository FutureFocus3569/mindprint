import type { Answers } from "./engine";

export type SavedMindprint = {
  version: 1;
  answers: Answers;
  traits: string[];
  hiddenOnCard: string[];
  headline: string;
  completedAt?: string;
};

const KEY = "mindprint.v1";

export function loadMindprint(): SavedMindprint | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as SavedMindprint) : null;
  } catch {
    return null;
  }
}

export function saveMindprint(m: SavedMindprint) {
  try {
    localStorage.setItem(KEY, JSON.stringify(m));
  } catch {}
}

export function clearMindprint() {
  try {
    localStorage.removeItem(KEY);
  } catch {}
}
