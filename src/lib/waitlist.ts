export type WaitlistList = "report" | "circle" | "find_my_people";
export type ConnectionStyle = "pen_pal" | "chat" | "either";

export type WaitlistState = { status: "idle" | "ok" | "error"; message: string };

export const CONSENT_TEXT: Record<WaitlistList, string> = {
  report: "Email me when the Mindprint report is ready. I can unsubscribe any time.",
  circle: "Email me an invitation when the founding circle opens. I can unsubscribe any time.",
  find_my_people:
    "Keep my email and the traits and interests I ticked so Mindprint can introduce me to people like me when matching opens. Nothing is shown to anyone until I say yes to a match. I can withdraw any time.",
};
