"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { serverSupabase } from "@/lib/supabase/session";
import { editsMap, teamMember } from "@/lib/deep-report/team";
import { getOrder } from "@/lib/deep-report/orders";
import { renderReport } from "@/lib/deep-report/render";
import { GUIDE_SECTIONS, reviewItems } from "@/lib/deep-report/content";

const PROMPTS = ["energy", "focus", "wish", "yourself"] as const;

/** The buyer sends their follow-up answers. Their saved Mindprint is attached on the server. */
export async function submitReportAnswers(formData: FormData) {
  const id = String(formData.get("order"));
  const supabase = await serverSupabase();
  if (!supabase) throw new Error("Sign-in isn’t switched on");
  const prompts: Record<string, string> = {};
  for (const k of PROMPTS) {
    const v = String(formData.get(k) ?? "").trim().slice(0, 2000);
    if (v) prompts[k] = v;
  }
  prompts.aiConsent = formData.get("aiConsent") === "no" ? "no" : "yes";
  const sections = formData.getAll("guide").map(String).filter((s) => s in GUIDE_SECTIONS || s === "wish");
  const { error } = await supabase.rpc("submit_report_answers", {
    order_id: id,
    p_name: String(formData.get("name") ?? "").trim() || "You",
    p_country: String(formData.get("country") ?? "").trim(),
    p_prompts: prompts,
    p_guide_sections: sections,
  });
  if (error) redirect(`/report/order/${id}?error=${error.message.includes("Mindprint") ? "mindprint" : "closed"}`);
  revalidatePath(`/report/order/${id}`);
  redirect(`/report/order/${id}`);
}

/** Team: make a free test order for yourself, to try the whole flow. */
export async function createTestOrder() {
  const team = await teamMember();
  if (!team) throw new Error("Only the Mindprint team can do this");
  const { data, error } = await team.supabase.from("report_orders").insert({ user_id: team.userId, source: "test" }).select("id").single();
  if (error || !data) throw new Error("Couldn’t create a test order");
  redirect(`/report/order/${(data as { id: string }).id}`);
}

export async function saveNote(formData: FormData) {
  const team = await teamMember();
  if (!team) throw new Error("Only the Mindprint team can do this");
  const id = String(formData.get("order"));
  await team.supabase.from("report_orders").update({ personal_note: String(formData.get("note") ?? "").trim().slice(0, 3000) || null }).eq("id", id);
  revalidatePath(`/team/reports/${id}`);
}

export async function approveAndSend(formData: FormData) {
  const team = await teamMember();
  if (!team) throw new Error("Only the Mindprint team can do this");
  const id = String(formData.get("order"));
  const order = await getOrder(id);
  if (!order || order.status !== "needs_review" || !order.answers) throw new Error("This report isn’t ready to send");
  const { edits, approvedCount } = await editsMap(team);
  if (order.source !== "test" && approvedCount < reviewItems().length) {
    redirect(`/team/reports/${id}?error=wording`);
  }
  const html = renderReport(
    {
      name: order.name ?? "You",
      country: order.country ?? undefined,
      date: order.submitted_at ?? undefined,
      answers: order.answers,
      prompts: order.prompts,
      guideSections: order.guide_sections ?? undefined,
      personalNote: order.personal_note ?? undefined,
    },
    edits,
  );
  const { error } = await team.supabase
    .from("report_orders")
    .update({ status: "sent", report_html: html, approved_at: new Date().toISOString(), approved_by: team.userId })
    .eq("id", id);
  if (error) throw new Error("Couldn’t send. Please try again.");
  revalidatePath("/team/reports");
  redirect(`/team/reports?sent=${id}`);
}
