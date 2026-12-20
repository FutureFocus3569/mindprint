"use client";

import { useEffect, useState } from "react";
import { browserSupabase } from "@/lib/supabase/browser";
import { loadMindprint, saveMindprint, type SavedMindprint } from "@/lib/mindprint/storage";

type Row = {
  answers: SavedMindprint["answers"];
  traits: string[];
  hidden_on_card: string[];
  headline: string;
  completed_at: string | null;
};

const DISMISS = "mindprint.sync-dismissed";

/**
 * Keeps a signed-in member's Mindprint in their account.
 * Nothing is uploaded without them tapping Save. A Mindprint already in the
 * account is copied to this device so it shows here too.
 */
export function AccountSync({ userId }: { userId: string }) {
  const [offer, setOffer] = useState<null | "new" | "replace">(null);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data, error } = await browserSupabase()
        .from("mindprints")
        .select("answers, traits, hidden_on_card, headline, completed_at")
        .eq("user_id", userId)
        .maybeSingle();
      if (cancelled || error) return;
      const row = data as Row | null;
      const local = loadMindprint();
      const dismissed = sessionStorage.getItem(DISMISS) === "1";
      if (row && !local) {
        saveMindprint({
          version: 1,
          answers: row.answers,
          traits: row.traits,
          hiddenOnCard: row.hidden_on_card,
          headline: row.headline,
          completedAt: row.completed_at ?? undefined,
        });
        window.dispatchEvent(new StorageEvent("storage"));
      } else if (local && !dismissed) {
        if (!row) setOffer("new");
        else if (JSON.stringify(row.answers) !== JSON.stringify(local.answers)) setOffer("replace");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  async function save() {
    const local = loadMindprint();
    if (!local) return;
    setState("saving");
    const { error } = await browserSupabase().from("mindprints").upsert({
      user_id: userId,
      answers: local.answers,
      traits: local.traits,
      hidden_on_card: local.hiddenOnCard,
      headline: local.headline,
      completed_at: local.completedAt ?? null,
      updated_at: new Date().toISOString(),
    });
    setState(error ? "error" : "saved");
    if (!error) setOffer(null);
  }

  function notNow() {
    sessionStorage.setItem(DISMISS, "1");
    setOffer(null);
  }

  if (state === "saved") {
    return <p role="status" className="rounded-3xl border border-line bg-surface p-5 text-ink-quiet">Saved. Your Mindprint is now in your account, and only you can see it.</p>;
  }
  if (!offer) return null;
  return (
    <section aria-labelledby="sync-heading" className="wash flex flex-col gap-3 rounded-3xl border border-line-strong p-5 md:p-6">
      <h2 id="sync-heading" className="font-display text-xl">
        {offer === "new" ? "Keep your Mindprint in your account?" : "Use the Mindprint from this device?"}
      </h2>
      <p className="text-ink-quiet">
        {offer === "new"
          ? "Right now it’s only saved on this device. Saving it means you can see it on your phone and computer. It stays private to you."
          : "Your account has a different Mindprint. Saving replaces it with the one on this device."}
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={save} disabled={state === "saving"} className="inline-flex min-h-11 items-center rounded-full bg-accent-fill px-5 font-medium text-accent-ink disabled:opacity-60">
          {state === "saving" ? "Saving…" : "Save to my account"}
        </button>
        <button type="button" onClick={notNow} className="inline-flex min-h-11 items-center rounded-full border border-line-strong px-5 text-ink">
          Not now
        </button>
      </div>
      {state === "error" && <p role="alert" className="text-sm">That didn’t save. Please try again in a moment.</p>}
    </section>
  );
}
