import { serverSupabase } from "@/lib/supabase/session";
import { editsMap, teamMember } from "@/lib/deep-report/team";
import { getOrder } from "@/lib/deep-report/orders";
import { renderReport } from "@/lib/deep-report/render";

const headers = {
  "Content-Type": "text/html; charset=utf-8",
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex",
  "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; font-src 'self'; img-src 'self' data:",
};

/** A Deep Report: as approved (for its owner), or a live draft (for the team). */
export async function GET(_req: Request, ctx: RouteContext<"/report/view/[id]">) {
  const { id } = await ctx.params;
  const order = await getOrder(id);
  if (!order) return new Response("Not found", { status: 404 });

  if (order.status === "sent") {
    const supabase = await serverSupabase();
    const { data } = await supabase!.from("report_orders").select("report_html").eq("id", id).maybeSingle();
    const html = (data as { report_html?: string } | null)?.report_html;
    if (html) return new Response(html, { headers });
  }

  const team = await teamMember();
  if (!team || !order.answers) return new Response("Not found", { status: 404 });
  const { edits } = await editsMap(team);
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
  return new Response(html, { headers });
}
