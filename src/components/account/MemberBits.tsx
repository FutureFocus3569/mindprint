import { Suspense } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import { currentMember } from "@/lib/supabase/session";
import { AccountSync } from "./AccountSync";
import { signOut } from "@/app/actions/account";

/* Small pieces that depend on who is signed in. Each streams in on its own. */

async function BannerText() {
  const member = await currentMember();
  return member
    ? "You’re signed in. Wavelengths and Mind Twins still show sample members while we build them, so posts and letters aren’t sent yet. "
    : "Preview with sample members. You’re not signed in, so nothing here is sent or saved. ";
}
export function MemberBannerText() {
  return <Suspense fallback="Preview with sample members. ">{<BannerText />}</Suspense>;
}

async function Sync() {
  const member = await currentMember();
  return member ? <AccountSync userId={member.id} /> : null;
}
export function TodaySync() {
  return <Suspense fallback={null}><Sync /></Suspense>;
}

async function Account() {
  const member = await currentMember();
  return member ? (
    <form action={signOut} className="flex flex-col items-center gap-2">
      <p className="text-sm text-ink-faint">Signed in as {member.email}. Only you see this.</p>
      <button type="submit" className="text-sm text-iris underline">Sign out</button>
    </form>
  ) : (
    <Link href="/" className="self-center text-sm">Leave the preview</Link>
  );
}
export function MeAccount() {
  return <Suspense fallback={null}><Account /></Suspense>;
}

async function Away() {
  if (await currentMember()) redirect("/member");
  return null;
}
export function RedirectIfSignedIn() {
  return <Suspense fallback={null}><Away /></Suspense>;
}
