import { serverSupabase } from "@/lib/supabase/session";
import { placeOf } from "@/lib/audience/places";
import { COMMUNITY } from "@/lib/community/config";

type Ctx = RouteContext<"/api/ad/[id]">;

async function count(request: Request, ctx: Ctx, click: boolean) {
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  const db = await serverSupabase();
  const { data, error } = (await db?.rpc("count_ad", { p_ad: id, p_country: placeOf(request.headers).country, p_click: click })) ?? {};
  if (error) console.error("Ad not counted", error.message);
  return (data as string | null) ?? null;
}

/** The ad was on screen. Adds one to its total; who saw it isn't kept. */
export async function POST(request: Request, ctx: Ctx) {
  await count(request, ctx, false);
  return new Response(null, { status: 204 });
}

/** The ad was clicked. Adds one, then goes to the advertiser without telling them who came or from which page. */
export async function GET(request: Request, ctx: Ctx) {
  const url = await count(request, ctx, true);
  return new Response(null, {
    status: 303,
    headers: { Location: url ?? COMMUNITY.home, "Referrer-Policy": "no-referrer", "Cache-Control": "no-store" },
  });
}
