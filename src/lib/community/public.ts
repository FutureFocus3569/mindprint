import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "@/lib/supabase/config";

/**
 * What signed-out visitors can read. Everything goes through the database's
 * public_* functions, which only ever return visible posts in public spaces,
 * so nothing here can show members-only content. Results are cached for a few
 * minutes and dropped straight away when anything changes (see PUBLIC_TAG).
 */
export const PUBLIC_TAG = "public-community";

export type PublicSpace = { slug: string; name: string; about: string; rule: string; post_count: number };
export type PublicPost = {
  id: string;
  space_slug: string;
  space_name: string;
  author: string;
  title: string;
  body: string;
  tag: string | null;
  wish: string;
  created_at: string;
  edited_at: string | null;
  last_activity_at: string;
  reply_count: number;
  same_count: number;
};
export type PublicReply = { id: string; parent_id: string | null; depth: number; author: string; body: string; helped: boolean; created_at: string };

async function rpc<T>(fn: string, args: Record<string, unknown> = {}): Promise<T[]> {
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
      method: "POST",
      headers: { apikey: SUPABASE_PUBLISHABLE_KEY, "Content-Type": "application/json" },
      body: JSON.stringify(args),
    });
    if (!res.ok) {
      console.error(`Public ${fn} failed`, res.status);
      return [];
    }
    return (await res.json()) as T[];
  } catch (e) {
    console.error(`Public ${fn} failed`, e);
    return [];
  }
}

function cached() {
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  cacheTag(PUBLIC_TAG);
}

export async function publicSpaces() {
  "use cache";
  cached();
  return rpc<PublicSpace>("public_spaces");
}

export async function publicPosts(space: string | null, before: string | null = null) {
  "use cache";
  cached();
  return rpc<PublicPost>("public_posts", { p_space: space, p_before: before, p_limit: 20 });
}

export async function publicPost(id: string) {
  "use cache";
  cached();
  if (!/^[0-9a-f-]{36}$/i.test(id)) return { post: null, replies: [] };
  const [posts, replies] = await Promise.all([rpc<PublicPost>("public_post", { p_id: id }), rpc<PublicReply>("public_replies", { p_post: id })]);
  return { post: posts[0] ?? null, replies: posts[0] ? replies : [] };
}

export async function publicSitemap() {
  "use cache";
  cached();
  return rpc<{ kind: "space" | "post"; slug: string; id: string | null; updated_at: string | null }>("public_sitemap");
}
