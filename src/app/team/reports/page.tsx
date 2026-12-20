import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ordersForReview } from "@/lib/deep-report/orders";
import { checkOrder } from "@/lib/deep-report/safety";
import { editsMap, teamMember } from "@/lib/deep-report/team";
import { reviewItems } from "@/lib/deep-report/content";
import { createTestOrder } from "@/app/actions/reports";

export const metadata: Metadata = { title: "Reports to approve" };

export default function ReportsPage(props: PageProps<"/team/reports">) {
  return (
    <Suspense fallback={<p className="py-10 text-ink-quiet">Loading…</p>}>
      <Reports {...props} />
    </Suspense>
  );
}

async function Reports({ searchParams }: PageProps<"/team/reports">) {
  const team = await teamMember();
  if (!team) {
    return <p className="py-16 text-center text-ink-quiet">This page is for the Mindprint team. <Link href="/signin">Sign in</Link></p>;
  }
  const { sent } = await searchParams;
  const orders = await ordersForReview();
  const ready = orders.filter((o) => o.status === "needs_review");
  const waiting = orders.filter((o) => o.status === "awaiting_answers");
  const { approvedCount } = await editsMap(team);
  const total = reviewItems().length;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-3xl font-light md:text-4xl">Reports to approve</h1>
      {sent && <p role="status" className="rounded-2xl border border-line bg-surface p-4">Sent. The buyer can now open their report.</p>}
      {approvedCount < total && (
        <p className="rounded-2xl border border-line-strong bg-surface p-4">
          {approvedCount} of {total} pieces of wording are approved. Paid reports can only be sent once all of them are.{" "}
          <Link href="/team/passages">Read the wording</Link>
        </p>
      )}

      {ready.length === 0 ? (
        <p className="text-ink-quiet">Nothing to approve right now.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {ready.map((o) => {
            const flags = checkOrder(o);
            return (
              <li key={o.id}>
                <Link href={`/team/reports/${o.id}`} className="flex items-center justify-between gap-4 rounded-3xl border border-line-strong bg-surface p-5 text-ink no-underline">
                  <span className="flex flex-col gap-1">
                    <span className="text-[17px]">{o.name}{o.source === "test" ? " · test" : ""}</span>
                    <span className="text-sm text-ink-faint">Answers sent {new Date(o.submitted_at!).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</span>
                  </span>
                  <span className="text-sm">
                    {flags.some((f) => f.level === "care") ? "⚠ Needs care" : flags.length ? `${flags.length} to check` : "Ready"}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {waiting.length > 0 && <p className="text-sm text-ink-faint">{waiting.length} paid, waiting for the buyer’s answers.</p>}

      <form action={createTestOrder} className="mt-6 border-t border-line pt-6">
        <p className="mb-3 text-sm text-ink-quiet">Try the whole thing yourself: a free test order on your own account.</p>
        <button className="inline-flex min-h-11 items-center rounded-full border border-line-strong px-5 text-ink">Make a test order for me</button>
      </form>
    </div>
  );
}
