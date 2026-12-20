import "server-only";
import { serverSupabase } from "@/lib/supabase/session";

/** The signed-in member, if they are on the Mindprint team. */
export async function teamMember() {
  const supabase = await serverSupabase();
  if (!supabase) return null;
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;
  const { data } = await supabase.from("profiles").select("role").eq("id", auth.user.id).maybeSingle();
  return (data as { role?: string } | null)?.role === "team" ? { supabase, userId: auth.user.id } : null;
}

export type Review = { key: string; content: Record<string, unknown> | null; approved: boolean };

export async function passageReviews(): Promise<Map<string, Review>> {
  const team = await teamMember();
  if (!team) return new Map();
  const { data } = await team.supabase.from("passage_reviews").select("key, content, approved");
  return new Map(((data ?? []) as Review[]).map((r) => [r.key, r]));
}

type Team = NonNullable<Awaited<ReturnType<typeof teamMember>>>;

/** The team's edits to the wording, and how many pieces are approved. */
export async function editsMap(team: Team) {
  const { data } = await team.supabase.from("passage_reviews").select("key, content, approved");
  const rows = (data ?? []) as Review[];
  return {
    edits: new Map(rows.map((r) => [r.key, r.content])),
    approvedCount: rows.filter((r) => r.approved).length,
  };
}
