import Link from "next/link";
import Image from "next/image";

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5 text-ink no-underline">
      <Image src="/mindprint-sample.svg" alt="" width={34} height={34} />
      <span className="font-display text-2xl font-medium tracking-tight">Mindprint</span>
    </Link>
  );
}
