import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { AUTH_ENABLED } from "@/lib/supabase/config";
import { RedirectIfSignedIn } from "@/components/account/MemberBits";
import { EmailCodeSignIn } from "@/components/account/EmailCodeSignIn";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default function SignInPage() {
  const btn = "flex min-h-13 w-full items-center justify-center rounded-full text-[16px] font-medium no-underline";
  const page = (
    <main id="main" className="mx-auto flex min-h-full w-full max-w-[420px] flex-1 flex-col items-center justify-center gap-6 px-6 py-12 text-center">
      {SITE.mindprint && (
        <div className="halo breathe flex size-52 items-center justify-center rounded-full">
          <Image src="/mindprint-sample.svg" alt="" width={160} height={160} priority />
        </div>
      )}
      <RedirectIfSignedIn />
      <h1 className="font-display text-4xl font-light leading-tight">Welcome to {SITE.mindprint ? "Mindprint" : SITE.name}</h1>
      <p className="text-ink-quiet">No passwords. We’ll send you a code.</p>
      {AUTH_ENABLED ? (
        <EmailCodeSignIn />
      ) : (
        <>
          <div className="flex w-full flex-col gap-3">
            <Link href="/member" className={`${btn} bg-ink text-page`}>Continue with Apple</Link>
            <Link href="/member" className={`${btn} border border-line-strong text-ink`}>Continue with Google</Link>
            <Link href="/member" className={`${btn} border border-line-strong text-ink`}>Email me a 6-digit code</Link>
          </div>
          <p className="rounded-2xl bg-lavender-soft px-4 py-3 text-sm text-ink-quiet">
            Preview: sign-in isn’t switched on yet. Any button opens the member area with sample members.
          </p>
        </>
      )}
      <p className="text-sm text-ink-faint">
        {SITE.mindprint
          ? "You stay anonymous. Other members only ever see your chosen name and your Mindprint. For adults 18 and over."
          : "You stay anonymous. Other members only ever see the username you choose. For adults 18 and over."}
      </p>
      <Link href="/" className="text-sm">Back to the site</Link>
    </main>
  );
  return SITE.mindprint ? page : <div className="overlap-app flex min-h-full flex-1 flex-col">{page}</div>;
}
