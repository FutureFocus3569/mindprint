/**
 * The community's name and wording, in one place so it can be renamed in minutes.
 * Courtney chose "The Overlap" on 21 Dec 2026.
 */
export const COMMUNITY = {
  name: "The Overlap",
  tab: "The Overlap",
  tagline: "Where your experiences overlap with other people’s.",
  space: "space",
  spaces: "spaces",
  home: "/member/community",
};

export const WISHES = [
  { value: "anything", label: "Happy to chat", reply: "Reply" },
  { value: "ideas", label: "Ideas welcome", reply: "Share an idea" },
  { value: "reassurance", label: "Reassurance", reply: "Reassure them" },
  { value: "just-listen", label: "Just listen", reply: "" },
] as const;
export type Wish = (typeof WISHES)[number]["value"];
export const wishLabel = (w: string) => WISHES.find((x) => x.value === w)?.label ?? "Happy to chat";

/** Optional notes that fold a post away until the reader chooses to open it. */
export const CONTENT_NOTES = ["Suicide", "Self-harm", "Abuse or trauma", "Eating and food", "Medical", "Grief", "Swearing", "Other heavy topic"];

export const REPORT_REASONS = [
  { value: "unkind", label: "Unkind or mocking" },
  { value: "harassment", label: "Harassing someone" },
  { value: "hate", label: "Hate or slurs" },
  { value: "sexual", label: "Sexual content" },
  { value: "personal-info", label: "Shares someone’s private details" },
  { value: "under-18", label: "Might be under 18" },
  { value: "spam", label: "Spam or selling" },
  { value: "worried", label: "I’m worried about this person" },
  { value: "other", label: "Something else" },
] as const;

export const GUIDELINES = [
  { t: "Share your own experience.", d: "Talk about what happens for you. Other people’s stories are theirs to tell." },
  { t: "Kindness first.", d: "Laugh with people, never at them. No mocking, slurs or pile-ons." },
  { t: "Respect how they asked to be answered.", d: "If someone asks you to just listen, send care instead of advice." },
  { t: "No diagnosing each other.", d: "Nobody here tells anyone what they are. You can share what helped you." },
  { t: "Keep private things private.", d: "No real names, addresses, workplaces or photos of other people. Never share anything that identifies a child." },
  { t: "Adults only.", d: "Everyone here is 18 or over. Nothing sexual, and no moving people to other apps." },
  { t: "No selling or medical claims.", d: "No ads, cures, supplements or treatment advice." },
  { t: "If you’re in danger, get real help.", d: "This is a peer community, not a crisis service. Free, confidential helplines are listed at findahelpline.com." },
];

/** Shown before posting when the words sound like someone may be at risk. The team is also told. */
export const CARE_PATTERN =
  /\b(suicid\w*|kill (my|him|her)self|end (it all|my life)|self[- ]?harm\w*|cutting myself|don'?t want to (live|be here)|want to die)\b/i;
