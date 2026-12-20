import "server-only";

/**
 * Minimal server-side Supabase REST client. Uses the secret key, so it must
 * only ever run on the server. Returns null when Supabase isn't configured yet.
 */
export function supabaseConfig() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return null;
  return { url: url.replace(/\/$/, ""), key };
}

export async function upsertRow(table: string, row: Record<string, unknown>, onConflict: string) {
  const config = supabaseConfig();
  if (!config) return { ok: false as const, reason: "not-configured" as const };
  const res = await fetch(`${config.url}/rest/v1/${table}?on_conflict=${encodeURIComponent(onConflict)}`, {
    method: "POST",
    headers: {
      apikey: config.key,
      Authorization: `Bearer ${config.key}`,
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates,return=minimal",
    },
    body: JSON.stringify(row),
    cache: "no-store",
  });
  if (!res.ok) {
    console.error(`Supabase insert into ${table} failed`, res.status, await res.text());
    return { ok: false as const, reason: "error" as const };
  }
  return { ok: true as const };
}
