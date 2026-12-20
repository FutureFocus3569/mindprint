import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { getOrder } from "@/lib/deep-report/orders";
import { checkOrder } from "@/lib/deep-report/safety";
import { teamMember } from "@/lib/deep-report/team";
import { approveAndSend, saveNote } from "@/app/actions/reports";

export const metadata: Metadata = { title: "Approve a report" };

export default function ReportReviewPage(props: PageProps<"/team/reports/[id]">) {
  return (
    <Suspense fallback={<p className="py-10 text-ink-quiet">Loading…</p>}>
      <Review {...props} />
    </Suspense>
  );
}

async function Review({ params, searchParams }: PageProps<"/team/reports/[id]">) {
  const { id } = await params;
  const { error } = await searchParams;
  const [team, order] = await Promise.all([teamMember(), getOrder(id)]);
  if (!team || !order) return <p className="py-16 text-center text-ink-quiet">Not found. <Link href="/team/reports">Back</Link></p>;
  const flags = checkOrder(order);
  const btn = "inline-flex min-h-12 items-center rounded-full px-6";

  return (
    <div className="flex flex-col gap-6">
      <Link href="/team/reports" className="text-sm">‹ All reports</Link>
      <h1 className="font-display text-3xl font-light">{order.name}’s Deep Report</h1>
      {order.status === "sent" && <p className="rounded-2xl border border-line bg-surface p-4">Already sent.</p>}
      {error === "wording" && (
        <p role="alert" className="rounded-2xl border border-line-strong bg-surface p-4">
          Not sent yet: some wording hasn’t been approved. <Link href="/team/passages">Finish reading the wording</Link>, then come back.
        </p>
      )}

      <section aria-labelledby="flags-h" className="flex flex-col gap-2">
        <h2 id="flags-h" className="text-[17px]">Things to check</h2>
        {flags.length === 0 ? (
          <p className="text-ink-quiet">Nothing flagged. Their own words and your note read fine.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {flags.map((f, i) => (
              <li key={i} className={`rounded-2xl border p-4 ${f.level === "care" ? "border-iris" : "border-line-strong"}`}>
                <p className="text-sm text-ink-faint">{f.level === "care" ? "⚠ Needs care" : "Wording"} · {f.where}</p>
                <p>“{f.text}”: {f.why}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <form action={saveNote} className="flex flex-col gap-2">
        <input type="hidden" name="order" value={order.id} />
        <label htmlFor="note" className="text-[17px]">Personal note at the start (optional)</label>
        <p className="text-sm text-ink-faint">
          {order.prompts.aiConsent === "no" ? "They asked for no AI help, so write this yourself or leave it empty." : "A few warm sentences in their own words. Leave empty to skip."}
        </p>
        <textarea id="note" name="note" rows={5} defaultValue={order.personal_note ?? ""} className="rounded-2xl border border-line-strong bg-surface p-4 text-[16px] text-ink" />
        <button className={`${btn} self-start border border-line-strong text-ink`}>Save note</button>
      </form>

      <section className="flex flex-col gap-2">
        <h2 className="text-[17px]">The report</h2>
        <iframe title={`Preview of ${order.name}’s report`} src={`/report/view/${order.id}?v=${(order.personal_note ?? "").length}`} className="h-[70vh] w-full rounded-2xl border border-line bg-white" />
        <a href={`/report/view/${order.id}`} target="_blank" rel="noopener" className="text-sm">Open full size</a>
      </section>

      {order.status === "needs_review" && (
        <form action={approveAndSend}>
          <input type="hidden" name="order" value={order.id} />
          <button className={`${btn} bg-accent-fill font-medium text-accent-ink`}>Approve and send</button>
        </form>
      )}
    </div>
  );
}
