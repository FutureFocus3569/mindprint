"use server";

import { redirect } from "next/navigation";
import { serverSupabase } from "@/lib/supabase/session";

export async function signOut() {
  const supabase = await serverSupabase();
  await supabase?.auth.signOut();
  redirect("/");
}
