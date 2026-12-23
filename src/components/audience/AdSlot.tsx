import { headers } from "next/headers";
import type { serverSupabase } from "@/lib/supabase/session";
import { placeOf } from "@/lib/audience/places";
import type { PickedAd } from "@/lib/audience/data";
import { AdCard } from "./AdCard";

type DB = NonNullable<Awaited<ReturnType<typeof serverSupabase>>>;

/** One ad, or nothing. Chosen by country and by the space on screen, never by who is looking. */
export async function AdSlot({ db, spaceId }: { db: DB; spaceId?: string }) {
  const { country } = placeOf(await headers());
  const { data } = await db.rpc("pick_ad", { p_country: country, p_space: spaceId ?? null });
  const ad = (data as PickedAd[] | null)?.[0];
  return ad ? <AdCard key={ad.id} ad={ad} /> : null;
}
