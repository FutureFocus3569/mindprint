"use client";

import { useActionState, useId } from "react";
import { joinWaitlist } from "@/app/actions/waitlist";
import { getCharacteristic } from "@/lib/characteristics";
import { CONSENT_TEXT, type WaitlistList, type WaitlistState } from "@/lib/waitlist";

type Props = {
  list: WaitlistList;
  button: string;
  /** "Find my people" only: the traits on this person's Mindprint they may choose to share. */
  traits?: string[];
};

const STYLES = [
  { value: "pen_pal", label: "Slow letters", hint: "Write when you feel like it. No rush to reply, no “seen” or typing dots." },
  { value: "chat", label: "Chat", hint: "Quicker back-and-forth messages." },
  { value: "either", label: "Either is fine", hint: "" },
];

export function WaitlistForm({ list, button, traits = [] }: Props) {
  const [state, action, pending] = useActionState<WaitlistState, FormData>(joinWaitlist, { status: "idle", message: "" });
  const id = useId();

  if (state.status === "ok") {
    return (
      <p role="status" className="rounded-2xl border border-line bg-surface p-5 text-[17px] leading-relaxed">
        {state.message}
      </p>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-5">
      <input type="hidden" name="list" value={list} />
      <div aria-hidden="true" className="hidden">
        <label>
          Website <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      {list === "find_my_people" && (
        <>
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 font-semibold">How would you like to talk with your Mind Twin?</legend>
            {STYLES.map((s, i) => (
              <label key={s.value} className="flex cursor-pointer items-start gap-3 rounded-2xl border border-line p-4">
                <input type="radio" name="connection_style" value={s.value} defaultChecked={i === 0} className="mt-1 size-5 accent-[#b3a6ff]" />
                <span className="flex flex-col">
                  <span className="font-medium">{s.label}</span>
                  {s.hint && <span className="text-sm text-ink-quiet">{s.hint}</span>}
                </span>
              </label>
            ))}
          </fieldset>

          {traits.length > 0 && (
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 font-semibold">What can we match you on?</legend>
              <p className="mb-1 text-sm text-ink-quiet">Only what you tick is shared, and only with Mindprint for now.</p>
              <div className="flex flex-wrap gap-2">
                {traits.map((slug) => {
                  const c = getCharacteristic(slug);
                  if (!c) return null;
                  return (
                    <label key={slug} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-line px-4">
                      <input type="checkbox" name="traits" value={slug} defaultChecked className="size-[18px] accent-[#b3a6ff]" />
                      {c.name}
                    </label>
                  );
                })}
              </div>
            </fieldset>
          )}

          <label className="flex flex-col gap-2">
            <span className="font-semibold">
              Your interests <span className="font-normal text-ink-quiet">(optional)</span>
            </span>
            <input
              type="text"
              name="interests"
              maxLength={500}
              placeholder="For example: trains, true crime, birds, Star Trek"
              className="min-h-12 rounded-xl border border-line-strong bg-surface-solid px-4 text-ink"
            />
          </label>
        </>
      )}

      <label className="flex flex-col gap-2">
        <span className="font-semibold">Email</span>
        <input
          type="email"
          name="email"
          required
          autoComplete="email"
          aria-describedby={`${id}-msg`}
          className="min-h-12 rounded-xl border border-line-strong bg-surface-solid px-4 text-ink"
        />
      </label>

      <label className="flex cursor-pointer items-start gap-3 text-[15px] leading-relaxed text-ink-quiet">
        <input type="checkbox" name="consent" value="yes" required className="mt-1 size-5 flex-none accent-[#b3a6ff]" />
        {CONSENT_TEXT[list]}
      </label>

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={pending}
          className="min-h-13 rounded-full bg-accent-fill px-7 font-semibold text-accent-ink disabled:opacity-60"
        >
          {pending ? "Saving…" : button}
        </button>
        <p id={`${id}-msg`} role="status" className="text-sm text-ink-quiet">
          {state.status === "error" ? state.message : ""}
        </p>
      </div>
    </form>
  );
}
