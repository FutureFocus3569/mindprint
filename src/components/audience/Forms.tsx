"use client";

import { startTransition, useActionState, useId, useState } from "react";
import { createAd, publishAudience, saveMyAudience, sendAdEnquiry } from "@/app/actions/audience";
import type { FormState } from "@/app/actions/community";
import { AGE_BANDS, GENDERS } from "@/lib/audience/config";
import type { Interest, MyAudience } from "@/lib/audience/data";

const input = "min-h-11 w-full rounded-2xl border border-line-strong bg-white p-3 text-ink";
const primary = "inline-flex min-h-11 items-center justify-center rounded-full bg-accent-fill px-6 font-medium text-accent-ink disabled:opacity-60";
const quiet = "inline-flex min-h-11 items-center justify-center rounded-full border border-line-strong px-5 text-ink disabled:opacity-60";
const chip = "flex min-h-11 cursor-pointer items-center rounded-full border border-line-strong px-4 text-sm has-[:checked]:border-lavender has-[:checked]:bg-lavender-soft has-[:checked]:font-medium has-[:focus-visible]:outline-2";

/** Submits without React's form reset, so what someone typed is kept if the answer is no. */
function keep(action: (form: FormData) => void) {
  return (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
    startTransition(() => action(form));
  };
}

function Message({ state }: { state: FormState }) {
  if (state.error) return <p role="alert" className="rounded-2xl border border-line-strong bg-lavender-soft p-3 text-sm">{state.error}</p>;
  return <p role="status" className="text-sm text-ink-quiet">{state.ok}</p>;
}

/** Optional age range, gender and interests. Remounted (by key) when the saved answers change. */
export function AboutYouForm({ mine, options, minGroup }: { mine: MyAudience | null; options: Interest[]; minGroup: number }) {
  const [state, action, pending] = useActionState(saveMyAudience, {});
  const id = useId();
  return (
    <form key={mine ? "saved" : "empty"} onSubmit={keep(action)} className="flex flex-col gap-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <span className="flex flex-col gap-2">
          <label htmlFor={`${id}-age`} className="font-medium">Age range</label>
          <select id={`${id}-age`} name="age" defaultValue={mine?.age_band ?? ""} className={input}>
            <option value="">Rather not say</option>
            {AGE_BANDS.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
          </select>
        </span>
        <span className="flex flex-col gap-2">
          <label htmlFor={`${id}-gender`} className="font-medium">Gender</label>
          <select id={`${id}-gender`} name="gender" defaultValue={mine?.gender ?? ""} className={input}>
            <option value="">Rather not say</option>
            {GENDERS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
          </select>
        </span>
      </div>
      <fieldset>
        <legend className="mb-2 font-medium">Interests</legend>
        <div className="flex flex-wrap gap-2">
          {options.map((o) => (
            <label key={o.slug} className={chip}>
              <input type="checkbox" name="interest" value={o.slug} defaultChecked={mine?.interests.includes(o.slug)} className="sr-only" />
              {o.label}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="flex cursor-pointer items-start gap-3">
        <input type="checkbox" name="agree" value="yes" defaultChecked={Boolean(mine)} className="mt-0.5 size-5 shrink-0 accent-[var(--lavender)]" />
        <span>Count my answers in group totals that advertisers can see. Groups smaller than {minGroup} people are never shown.</span>
      </label>
      <Message state={state} />
      <div className="flex flex-wrap gap-3">
        <button type="submit" name="do" value="save" disabled={pending} className={primary}>{pending ? "Saving…" : "Save"}</button>
        {mine && <button type="submit" name="do" value="delete" disabled={pending} className={quiet}>Delete my answers</button>}
      </div>
    </form>
  );
}

export function EnquiryForm() {
  const [state, action, pending] = useActionState(sendAdEnquiry, {});
  const id = useId();
  if (state.ok) return <p role="status" className="rounded-lg border border-line bg-white p-5 text-lg">{state.ok}</p>;
  const field = (name: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <span className="flex flex-col gap-1.5">
      <label htmlFor={`${id}-${name}`} className="font-medium">{label}</label>
      <input id={`${id}-${name}`} name={name} className={input} {...props} />
    </span>
  );
  return (
    <form onSubmit={keep(action)} className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {field("contact", "Your name", { required: true, minLength: 2, maxLength: 80, autoComplete: "name" })}
        {field("business", "Business or organisation", { required: true, minLength: 2, maxLength: 100, autoComplete: "organization" })}
        {field("email", "Email", { required: true, type: "email", maxLength: 254, autoComplete: "email" })}
        {field("website", "Website (optional)", { maxLength: 200, autoComplete: "url", placeholder: "example.com" })}
      </div>
      <span className="flex flex-col gap-1.5">
        <label htmlFor={`${id}-message`} className="font-medium">What would you like to advertise, where, and when?</label>
        <textarea id={`${id}-message`} name="message" required minLength={10} maxLength={1500} rows={5} className={input} />
      </span>
      <input name="fax" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      <p className="text-sm text-ink-faint">We use these details only to reply to you.</p>
      <Message state={state} />
      <button type="submit" disabled={pending} className={`${primary} self-start`}>{pending ? "Sending…" : "Send"}</button>
    </form>
  );
}

export function PublishForm({ published, renewable }: { published: boolean; renewable: boolean }) {
  const [state, action, pending] = useActionState(publishAudience, {});
  return (
    <form onSubmit={keep(action)} className="flex flex-col items-start gap-3">
      <Message state={state} />
      <span className="flex flex-wrap gap-3">
        {(!published || renewable) && <button type="submit" name="on" value="yes" disabled={pending} className={primary}>{published ? "Publish the latest numbers" : "Publish to advertisers"}</button>}
        {published && <button type="submit" name="on" value="no" disabled={pending} className={quiet}>Hide from advertisers</button>}
      </span>
    </form>
  );
}

export function AdForm({ countries, spaces, today }: { countries: { code: string; name: string }[]; spaces: { id: string; name: string }[]; today: string }) {
  const [state, action, pending] = useActionState(createAd, {});
  const [picked, setPicked] = useState<string[]>([]);
  const id = useId();
  const name = (code: string) => countries.find((c) => c.code === code)?.name ?? code;
  const field = (n: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <span className="flex flex-col gap-1.5">
      <label htmlFor={`${id}-${n}`} className="font-medium">{label}</label>
      <input id={`${id}-${n}`} name={n} className={input} {...props} />
    </span>
  );
  return (
    <form onSubmit={keep(action)} className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {field("advertiser", "Advertiser (members see this)", { required: true, minLength: 2, maxLength: 60 })}
        {field("paid_by", "Who paid, if someone else", { maxLength: 60 })}
      </div>
      {field("headline", "Headline", { required: true, minLength: 5, maxLength: 70 })}
      {field("body", "One more line (optional)", { maxLength: 160 })}
      {field("url", "Link", { required: true, type: "url", maxLength: 500, placeholder: "https://" })}
      <div className="grid gap-4 sm:grid-cols-2">
        {field("starts", "First day", { required: true, type: "date", defaultValue: today })}
        {field("ends", "Last day", { required: true, type: "date", min: today })}
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor={`${id}-country`} className="font-medium">Countries <span className="font-normal text-ink-faint">({picked.length ? "only these" : "everywhere, unless you choose some"})</span></label>
        <select id={`${id}-country`} value="" onChange={(e) => e.target.value && setPicked((p) => [...p, e.target.value])} className={input}>
          <option value="">Add a country</option>
          {countries.filter((c) => !picked.includes(c.code)).map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
        </select>
        {picked.length > 0 && (
          <span className="flex flex-wrap gap-2">
            {picked.map((c) => (
              <span key={c}>
                <input type="hidden" name="country" value={c} />
                <button type="button" onClick={() => setPicked((p) => p.filter((x) => x !== c))} aria-label={`Remove ${name(c)}`} className={quiet}>{name(c)} ×</button>
              </span>
            ))}
          </span>
        )}
      </div>
      <fieldset>
        <legend className="mb-2 font-medium">Only in these spaces <span className="font-normal text-ink-faint">(leave blank for the home feed and every space that allows ads)</span></legend>
        {spaces.length ? (
          <div className="flex flex-wrap gap-2">
            {spaces.map((s) => (
              <label key={s.id} className={chip}><input type="checkbox" name="space" value={s.id} className="sr-only" />{s.name}</label>
            ))}
          </div>
        ) : (
          <p className="text-sm text-ink-quiet">No space allows ads yet, so this will show on the home feed only.</p>
        )}
      </fieldset>
      <Message state={state} />
      <button type="submit" disabled={pending} className={`${primary} self-start`}>{pending ? "Saving…" : "Save as draft"}</button>
    </form>
  );
}
