import type { Metadata } from "next";
import Link from "next/link";
import { MyPrint } from "@/components/member/MyPrint";
import { getCharacteristic } from "@/lib/characteristics";
import { ME } from "@/lib/member/sample";
import { MeAccount } from "@/components/account/MemberBits";

export const metadata: Metadata = { title: "Me" };

export default function MePage() {
  const rows = [
    { href: "/mindprint", t: "My Mindprint", d: "Your 12 parts · make a share card" },
    { href: "/member/me", t: "What I share", d: `${ME.sharing.map((s) => getCharacteristic(s)?.name).join(", ")} · ${ME.interests}` },
    { href: "/report", t: "Deep Report", d: "Join the waitlist" },
    { href: "/privacy", t: "Privacy", d: "Private by default. Download or delete everything any time." },
  ];
  return (
    <div className="flex max-w-[760px] flex-col gap-6 py-6 md:py-10">
      <section className="flex flex-col items-center gap-3 text-center">
        <div className="halo flex size-52 items-center justify-center rounded-full">
          <MyPrint className="size-[82%]" />
        </div>
        <h1 className="font-display text-3xl font-light">{ME.name}</h1>
        <p className="text-ink-quiet">“{ME.headline}”</p>
        <span className="rounded-full border border-iris px-3 py-1 text-xs tracking-[0.06em] text-iris">
          FOUNDING MIND #{String(ME.founding).padStart(3, "0")}
        </span>
      </section>
      <nav aria-label="Your settings" className="overflow-hidden rounded-3xl border border-line bg-surface">
        {rows.map((r, i) => (
          <Link key={r.t} href={r.href} className={`flex items-center justify-between gap-4 px-5 py-4 text-ink no-underline ${i ? "border-t border-line" : ""}`}>
            <span className="flex flex-col gap-0.5">
              <span className="text-[17px]">{r.t}</span>
              <span className="text-sm text-ink-faint">{r.d}</span>
            </span>
            <span aria-hidden="true" className="text-ink-faint">›</span>
          </Link>
        ))}
      </nav>
      <p className="text-center text-sm text-ink-faint">Look and comfort settings are in the Comfort button at the top.</p>
      <MeAccount />
    </div>
  );
}
