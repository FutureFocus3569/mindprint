import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { getOrder } from "@/lib/deep-report/orders";
import { FOLLOW_UP, GUIDE_SECTIONS } from "@/lib/deep-report/content";
import { submitReportAnswers } from "@/app/actions/reports";

export const metadata: Metadata = { title: "Your Deep Report", robots: { index: false } };

export default function OrderPage(props: PageProps<"/report/order/[id]">) {
  return (
    <main id="main" className="mx-auto w-full max-w-[720px] flex-1 px-5 py-10 sm:px-8 md:py-16">
      <Suspense fallback={<p className="text-ink-quiet">Loading…</p>}>
        <Order {...props} />
      </Suspense>
    </main>
  );
}

async function Order({ params, searchParams }: PageProps<"/report/order/[id]">) {
  const { id } = await params;
  const { error } = await searchParams;
  const order = await getOrder(id);
  if (!order) {
    return (
      <div className="flex flex-col gap-3 text-center">
        <h1 className="font-display text-3xl font-light">We couldn’t find that report</h1>
        <p className="text-ink-quiet">Please sign in with the email you used when you ordered it.</p>
        <Link href="/signin">Sign in</Link>
      </div>
    );
  }

  if (order.status === "sent") {
    return (
      <div className="flex flex-col items-center gap-4 text-center">
        <p className="text-xs uppercase tracking-[0.1em] text-iris">Deep Report</p>
        <h1 className="font-display text-4xl font-light">Your report is ready</h1>
        <p className="max-w-[480px] text-ink-quiet">To keep a copy, open it and use your browser’s Print, then “Save as PDF”.</p>
        <a href={`/report/view/${order.id}`} className="inline-flex min-h-12 items-center rounded-full bg-accent-fill px-6 font-medium text-accent-ink no-underline">
          Open my Deep Report
        </a>
      </div>
    );
  }

  if (order.status === "needs_review") {
    return (
      <div className="flex flex-col items-center gap-4 text-center">
        <p className="text-xs uppercase tracking-[0.1em] text-iris">Deep Report</p>
        <h1 className="font-display text-4xl font-light">Thank you. We’re preparing your report.</h1>
        <p className="max-w-[480px] text-ink-quiet">
          A person on the Mindprint team reads every report before it’s sent. We’ll email you when it’s ready, usually within 3 working days.
        </p>
        <Link href="/member">Back to Mindprint</Link>
      </div>
    );
  }

  if (order.status === "refunded") {
    return <p className="text-center text-ink-quiet">This order was refunded.</p>;
  }

  const field = "w-full rounded-2xl border border-line-strong bg-surface p-4 text-[17px] text-ink";
  const choices = Object.fromEntries(FOLLOW_UP.choices.map((c) => [c.id, c]));
  return (
    <form action={submitReportAnswers} className="flex flex-col gap-8">
      <input type="hidden" name="order" value={order.id} />
      <header className="flex flex-col gap-3">
        <p className="text-xs uppercase tracking-[0.1em] text-iris">Deep Report · a few questions</p>
        <h1 className="font-display text-4xl font-light">Make it yours</h1>
        <p className="text-ink-quiet">{FOLLOW_UP.intro}</p>
      </header>

      {error === "mindprint" && (
        <p role="alert" className="rounded-2xl border border-line-strong bg-surface p-4">
          Your report is built from your Mindprint, and we can’t find one in your account yet.{" "}
          <Link href="/mindprint">Make or open your Mindprint</Link>, then choose <strong>Save to my account</strong> on your Today page.
        </p>
      )}
      {error === "closed" && <p role="alert" className="rounded-2xl border border-line-strong bg-surface p-4">These answers have already been sent.</p>}

      <label className="flex flex-col gap-2">
        <span className="text-[17px]">{choices.name.question}</span>
        <span className="text-sm text-ink-faint">{choices.name.hint}</span>
        <input name="name" maxLength={40} required className={`${field} min-h-13`} />
      </label>
      <label className="flex flex-col gap-2">
        <span className="text-[17px]">{choices.country.question}</span>
        <span className="text-sm text-ink-faint">{choices.country.hint}</span>
        <input name="country" maxLength={60} autoComplete="country-name" className={`${field} min-h-13`} />
      </label>

      {FOLLOW_UP.prompts.map((p) => (
        <label key={p.id} className="flex flex-col gap-2">
          <span className="text-[17px]">{p.question} <span className="text-sm text-ink-faint">(optional)</span></span>
          <span className="text-sm text-ink-faint">{p.hint}</span>
          <textarea name={p.id} rows={4} maxLength={2000} className={field} />
        </label>
      ))}

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-[17px]">{choices.guideSections.question}</legend>
        {[...Object.entries(GUIDE_SECTIONS), ["wish", "Please know"] as [string, string]].map(([key, label]) => (
          <label key={key} className="flex items-center gap-3">
            <input type="checkbox" name="guide" value={key} defaultChecked className="size-5" />
            {label}
          </label>
        ))}
      </fieldset>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-[17px]">{choices.aiConsent.question}</legend>
        <label className="flex items-center gap-3"><input type="radio" name="aiConsent" value="yes" defaultChecked className="size-5" /> Yes</label>
        <label className="flex items-center gap-3"><input type="radio" name="aiConsent" value="no" className="size-5" /> No, please have it written by hand only</label>
      </fieldset>

      <button type="submit" className="inline-flex min-h-13 items-center justify-center self-start rounded-full bg-accent-fill px-7 font-medium text-accent-ink">
        Send my answers
      </button>
    </form>
  );
}
