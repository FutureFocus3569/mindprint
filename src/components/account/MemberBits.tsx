import { Suspense } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import { currentMember } from "@/lib/supabase/session";
import { AccountSync } from "./AccountSync";
import { signOut } from "@/app/actions/account";
import { myOrders } from "@/lib/deep-report/orders";
import { teamMember } from "@/lib/deep-report/team";

/* Small pieces that depend on who is signed in. Each streams in on its own. */

async function BannerText() {
  const member = await currentMember();
  return member
    ? "You’re signed in. Today and Mind Twins still show sample members while we build them, so letters aren’t sent yet. "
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
  if (!member) return <Link href="/" className="self-center text-sm">Leave the preview</Link>;
  const [orders, team] = await Promise.all([myOrders(), teamMember()]);
  const link = "rounded-full border border-line-strong px-5 py-2.5 text-ink no-underline";
  return (
    <div className="flex flex-col items-center gap-4">
      {(orders.length > 0 || team) && (
        <div className="flex flex-wrap justify-center gap-2">
          {orders[0] && <Link href={`/report/order/${orders[0].id}`} className={link}>My Deep Report</Link>}
          {team && <Link href="/team/reports" className={link}>Team: reports</Link>}
          {team && <Link href="/team/passages" className={link}>Team: wording</Link>}
          {team && <Link href="/team/community" className={link}>Team: community</Link>}
        </div>
      )}
    <form action={signOut} className="flex flex-col items-center gap-2">
      <p className="text-sm text-ink-faint">Signed in as {member.email}. Only you see this.</p>
      <button type="submit" className="text-sm text-iris underline">Sign out</button>
    </form>
    </div>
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
