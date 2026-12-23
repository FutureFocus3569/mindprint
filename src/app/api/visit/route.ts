import { serverSupabase } from "@/lib/supabase/session";
import { placeOf } from "@/lib/audience/places";

/** Adds today's visit to the daily and monthly totals. The database counts each member once. */
export async function POST(request: Request) {
  const place = placeOf(request.headers);
  const db = await serverSupabase();
  const { error } = (await db?.rpc("record_visit", { p_country: place.country, p_region: place.region })) ?? {};
  if (error) console.error("Visit not counted", error.message);
  return new Response(null, { status: 204 });
}
