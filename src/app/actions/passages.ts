"use server";

import { revalidatePath } from "next/cache";
import { reviewItems } from "@/lib/deep-report/content";
import { teamMember } from "@/lib/deep-report/team";

const KNOWN = new Set(reviewItems().map((i) => i.key));
const FIELDS: Record<"area" | "passage", string[]> = {
  passage: ["experience", "tryThis", "tellOthers"],
  area: ["intro", "glance.left", "glance.middle", "glance.right", "familiar.left", "familiar.right"],
};

async function write(key: string, row: { approved: boolean; content?: Record<string, unknown> | null }) {
  if (!KNOWN.has(key)) throw new Error("Unknown passage");
  const team = await teamMember();
  if (!team) throw new Error("Only the Mindprint team can do this");
  const { error } = await team.supabase.from("passage_reviews").upsert({
    key,
    ...row,
    updated_by: team.userId,
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error("Couldn’t save. Please try again.");
  revalidatePath("/team/passages");
}

export async function approvePassage(formData: FormData) {
  await write(String(formData.get("key")), { approved: true });
}

export async function unapprovePassage(formData: FormData) {
  await write(String(formData.get("key")), { approved: false });
}

export async function editPassage(formData: FormData) {
  const key = String(formData.get("key"));
  const kind = key.startsWith("area.") ? "area" : "passage";
  const content: Record<string, unknown> = {};
  for (const field of FIELDS[kind]) {
    const value = String(formData.get(field) ?? "").trim();
    if (!value) continue;
    const [a, b] = field.split(".");
    if (b) content[a] = { ...((content[a] as object) ?? {}), [b]: value };
    else content[a] = value;
  }
  await write(key, { approved: true, content });
}

export async function resetPassage(formData: FormData) {
  await write(String(formData.get("key")), { approved: false, content: null });
}
