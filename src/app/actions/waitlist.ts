"use server";

import { getCharacteristic } from "@/lib/characteristics";
import { upsertRow } from "@/lib/supabase/server";
import { CONSENT_TEXT, type ConnectionStyle, type WaitlistList, type WaitlistState } from "@/lib/waitlist";

const LISTS: WaitlistList[] = ["report", "circle", "find_my_people"];
const STYLES: ConnectionStyle[] = ["pen_pal", "chat", "either"];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function joinWaitlist(_prev: WaitlistState, form: FormData): Promise<WaitlistState> {
  // Honeypot: real people never fill this hidden field.
  if (String(form.get("website") ?? "")) return { status: "ok", message: "Thank you, you're on the list." };

  const list = String(form.get("list")) as WaitlistList;
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!LISTS.includes(list)) return { status: "error", message: "Something went wrong. Please try again." };
  if (!EMAIL.test(email) || email.length > 254) return { status: "error", message: "Please check your email address." };
  if (form.get("consent") !== "yes") return { status: "error", message: "Please tick the box so we can keep your details." };

  const row: Record<string, unknown> = { email, list, consent_text: CONSENT_TEXT[list], consented_at: new Date().toISOString() };

  if (list === "find_my_people") {
    const style = String(form.get("connection_style") ?? "") as ConnectionStyle;
    if (!STYLES.includes(style)) return { status: "error", message: "Please choose slow letters, chat or either." };
    row.connection_style = style;
    row.shared_traits = form
      .getAll("traits")
      .map(String)
      .filter((s) => getCharacteristic(s))
      .slice(0, 30);
    const interests = String(form.get("interests") ?? "").trim().slice(0, 500);
    row.interests = interests || null;
  }

  const result = await upsertRow("waitlist", row, "email,list");
  if (!result.ok) {
    return {
      status: "error",
      message:
        result.reason === "not-configured"
          ? "Sign-ups aren't switched on yet. Please check back soon."
          : "We couldn't save that just now. Please try again in a moment.",
    };
  }

  const thanks: Record<WaitlistList, string> = {
    report: "You're on the list. We'll email you when the report is ready.",
    circle: "You're on the list. We'll email your invitation when the circle opens.",
    find_my_people: "You're in. We'll email you when your first introductions are ready.",
  };
  return { status: "ok", message: thanks[list] };
}
