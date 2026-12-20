import type { Metadata } from "next";
import { Suspense } from "react";
import { MindprintJourney } from "@/components/MindprintJourney";

export const metadata: Metadata = {
  title: "Make your Mindprint",
  description: "Reflect on how you experience the world and receive an artwork that is entirely yours.",
};

export default function MindprintPage() {
  return (
    <Suspense>
      <MindprintJourney />
    </Suspense>
  );
}
