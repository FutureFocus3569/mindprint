import type { Metadata } from "next";
import Link from "next/link";
import { StartWavelength } from "@/components/member/StartWavelength";

export const metadata: Metadata = { title: "Start a Wavelength" };

export default function NewWavelengthPage() {
  return (
    <div className="flex max-w-[760px] flex-col gap-6 py-6 md:py-10">
      <Link href="/member/wavelengths" className="text-sm text-ink-faint">‹ Wavelengths</Link>
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-4xl font-light">Start a Wavelength</h1>
        <p className="text-ink-quiet">A small, kind space for one topic. We’ll show you any that already exist as you type.</p>
      </div>
      <StartWavelength />
    </div>
  );
}
