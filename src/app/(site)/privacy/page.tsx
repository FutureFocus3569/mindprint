import type { Metadata } from "next";
import { ParentPrivacy } from "@/components/parent/ParentSite";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: "Your privacy" };

const POINTS = [
  ["Your answers stay on your device", "Until you choose to save to an account, your Mindprint answers are stored only in this browser. We never see them."],
  ["Private by default", "Nothing about your Mindprint is shared unless you make a share card, and you choose every trait it shows."],
  ["Waitlists", "If you join a waitlist, we keep your email and, for Find my people, only the traits, interests and connection style you ticked. They're used only to contact you or introduce you, and only staff can see them. Email us to be removed."],
  ["No selling, no advertising", "We will never sell your information or use it for advertising."],
  ["No diagnosis", "Mindprint is for reflection. It does not diagnose, screen for or treat any condition."],
  ["Delete any time", "You can delete your Mindprint from this device at any time from your Mindprint page."],
];

export default function PrivacyPage() {
  if (!SITE.mindprint) return <ParentPrivacy />;
  return (
    <main className="mx-auto flex max-w-[860px] flex-col gap-8 px-6 pb-24 pt-4 sm:px-8">
      <h1 className="font-display text-5xl font-light sm:text-6xl">Your privacy</h1>
      <p className="text-lg text-ink-quiet">The plain-language version. A full privacy policy will be published before accounts open.</p>
      <dl className="flex flex-col gap-6">
        {POINTS.map(([t, d]) => (
          <div key={t} className="flex flex-col gap-1.5 border-t border-line pt-5">
            <dt className="text-xl font-semibold">{t}</dt>
            <dd className="leading-relaxed text-ink-quiet">{d}</dd>
          </div>
        ))}
      </dl>
    </main>
  );
}
