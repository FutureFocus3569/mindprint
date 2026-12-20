/**
 * Public Supabase settings for the Mindprint project. The publishable key is
 * designed to be public (it ships to every browser); row-level security decides
 * what each signed-in member can read or change. Set the variables to override,
 * or set NEXT_PUBLIC_AUTH_PREVIEW=1 to keep sign-in in preview mode.
 */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://ooktbgdevbutxsavazav.supabase.co";
export const SUPABASE_PUBLISHABLE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "sb_publishable_iOvQ9-cb1EBCFEoTwS9oWw_rBC_zdNf";
export const AUTH_ENABLED = process.env.NEXT_PUBLIC_AUTH_PREVIEW !== "1" && Boolean(SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY);
