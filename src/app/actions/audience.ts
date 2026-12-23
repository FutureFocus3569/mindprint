"use server";

import { revalidatePath } from "next/cache";
import { serverSupabase } from "@/lib/supabase/session";
import { COMMUNITY } from "@/lib/community/config";
import type { FormState } from "./community";

const str = (f: FormData, k: string, max: number) => String(f.get(k) ?? "").trim().slice(0, max);

async function call(fn: string, args: Record<string, unknown> = {}): Promise<string | null> {
  const db = await serverSupabase();
  if (!db) return "Sign-in isn’t switched on.";
  const { error } = await db.rpc(fn, args);
  if (!error) return null;
  // P0001 is a message we wrote ourselves. Anything else gets a calm general one.
  if (error.code === "P0001") return `${error.message}.`;
  console.error(`${fn} failed`, error.message);
  return "Something went wrong. Please check the form and try again.";
}

async function must(fn: string, args?: Record<string, unknown>) {
  const problem = await call(fn, args);
  if (problem) throw new Error(problem);
}

/* ---- Members ---- */

export async function saveMyAudience(_: FormState, form: FormData): Promise<FormState> {
  const removing = form.get("do") === "delete";
  const problem = removing
    ? await call("delete_my_audience")
    : await call("save_my_audience", {
        p_age: str(form, "age", 10),
        p_gender: str(form, "gender", 20),
        p_interests: form.getAll("interest").map(String).slice(0, 40),
        p_agree: form.get("agree") === "yes",
      });
  if (problem) return { error: problem };
  revalidatePath(COMMUNITY.home, "layout");
  return { ok: removing ? "Deleted. We no longer hold these answers." : "Saved. Thank you, this helps keep it free." };
}

export async function reportAd(_: FormState, form: FormData): Promise<FormState> {
  const problem = await call("report_ad", { p_ad: str(form, "ad", 40) });
  return problem ? { error: problem } : { ok: "Thank you. The team will look at this ad." };
}

/* ---- Advertisers ---- */

export async function sendAdEnquiry(_: FormState, form: FormData): Promise<FormState> {
  const thanks = { ok: "Thank you. We read every message and will reply by email." };
  // Honeypot: real people never fill this hidden field.
  if (str(form, "fax", 10)) return thanks;
  const args = {
    p_business: str(form, "business", 100),
    p_contact: str(form, "contact", 80),
    p_email: str(form, "email", 254),
    p_website: str(form, "website", 200),
    p_message: str(form, "message", 1500),
  };
  if (args.p_business.length < 2 || args.p_contact.length < 2) return { error: "Please add your name and your business." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(args.p_email)) return { error: "Please check your email address." };
  if (args.p_message.length < 10) return { error: "Please tell us a little more about what you’d like to advertise." };
  const problem = await call("send_ad_enquiry", args);
  return problem ? { error: problem } : thanks;
}

/* ---- Team ---- */

export async function publishAudience(_: FormState, form: FormData): Promise<FormState> {
  const on = form.get("on") === "yes";
  const problem = await call("mod_publish_audience", { p_on: on });
  if (problem) return { error: problem };
  revalidatePath("/team/audience");
  revalidatePath("/advertise");
  return { ok: on ? "Published on the advertise page." : "Hidden from advertisers." };
}

export async function setAdsOn(form: FormData) {
  await must("mod_set_ads_on", { p_on: form.get("on") === "yes" });
  revalidatePath("/team/ads");
}

export async function setAdSpace(form: FormData) {
  await must("mod_set_ad_space", { p_space: str(form, "space", 40), p_on: form.get("on") === "yes" });
  revalidatePath("/team/ads");
}

export async function setAdStatus(form: FormData) {
  await must("mod_set_ad_status", { p_ad: str(form, "ad", 40), p_status: str(form, "status", 10) });
  revalidatePath("/team/ads");
}

export async function setEnquiry(form: FormData) {
  await must("mod_set_enquiry", { p_enquiry: str(form, "enquiry", 40), p_status: str(form, "status", 10) });
  revalidatePath("/team/ads");
}

export async function createAd(_: FormState, form: FormData): Promise<FormState> {
  const url = str(form, "url", 500);
  const starts = str(form, "starts", 10);
  const ends = str(form, "ends", 10);
  if (!/^https:\/\/\S+\.\S+/.test(url)) return { error: "The link needs to start with https://" };
  if (!starts || !ends || ends < starts) return { error: "The last day needs to be on or after the first day." };
  const problem = await call("mod_create_ad", {
    p_advertiser: str(form, "advertiser", 60),
    p_paid_by: str(form, "paid_by", 60),
    p_headline: str(form, "headline", 70),
    p_body: str(form, "body", 160),
    p_url: url,
    p_countries: form.getAll("country").map(String),
    p_spaces: form.getAll("space").map(String),
    p_starts: starts,
    p_ends: ends,
  });
  if (problem) return { error: problem };
  revalidatePath("/team/ads");
  return { ok: "Saved as a draft below. Nobody sees it until you approve it." };
}
