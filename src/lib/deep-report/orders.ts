import "server-only";
import { serverSupabase } from "@/lib/supabase/session";

export type Order = {
  id: string;
  user_id: string;
  status: "awaiting_answers" | "needs_review" | "sent" | "refunded";
  name: string | null;
  country: string | null;
  answers: Record<string, number> | null;
  prompts: Record<string, string>;
  guide_sections: string[] | null;
  personal_note: string | null;
  source: string;
  created_at: string;
  submitted_at: string | null;
  approved_at: string | null;
};

const COLUMNS = "id, user_id, status, name, country, answers, prompts, guide_sections, personal_note, source, created_at, submitted_at, approved_at";

/** An order the signed-in person may see (their own, or any order for the team). */
export async function getOrder(id: string): Promise<Order | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await serverSupabase();
  if (!supabase) return null;
  const { data } = await supabase.from("report_orders").select(COLUMNS).eq("id", id).maybeSingle();
  return (data as Order | null) ?? null;
}

export async function myOrders(): Promise<Order[]> {
  const supabase = await serverSupabase();
  if (!supabase) return [];
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return [];
  const { data } = await supabase.from("report_orders").select(COLUMNS).eq("user_id", auth.user.id).order("created_at", { ascending: false });
  return (data as Order[] | null) ?? [];
}

export async function ordersForReview(): Promise<Order[]> {
  const supabase = await serverSupabase();
  if (!supabase) return [];
  const { data } = await supabase.from("report_orders").select(COLUMNS).in("status", ["needs_review", "awaiting_answers"]).order("submitted_at", { ascending: true, nullsFirst: false });
  return (data as Order[] | null) ?? [];
}
