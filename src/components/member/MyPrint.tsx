"use client";

import { useSyncExternalStore } from "react";
import { MindprintArt } from "@/components/MindprintArt";
import { generateMindprint } from "@/lib/mindprint/engine";
import { loadMindprint } from "@/lib/mindprint/storage";
import { ME, sampleAnswers } from "@/lib/member/sample";

const noop = (cb: () => void) => {
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
};
const read = () => {
  const saved = loadMindprint();
  return saved ? JSON.stringify(saved.answers) : null;
};

/** Shows the visitor's own saved Mindprint if they made one on this device, otherwise Sky's sample. */
export function MyPrint({ className }: { className?: string }) {
  const raw = useSyncExternalStore(noop, read, () => null);
  const answers = raw ? JSON.parse(raw) : sampleAnswers(ME.name);
  return <MindprintArt art={generateMindprint(answers)} label="Your Mindprint" className={className} />;
}
