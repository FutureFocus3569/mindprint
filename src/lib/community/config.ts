/**
 * The community's name and wording, in one place so it can be renamed in minutes.
 * The name: Wevven ("we" + "woven", rhymes with seven), chosen 24 Dec 2026. Change it here only:
 * trade mark and handle checks were still running when it was chosen.
 */
export const COMMUNITY = {
  name: "Wevven",
  tab: "Wevven",
  tagline: "Support from parents who’ve been there.",
  space: "space",
  spaces: "spaces",
  home: "/member/community",
  /** Daily questions are switched off (23 Dec 2026). The data and pages stay, so this can be turned back on. */
  dailyQuestions: false,
  /** Mindprint trait flair and Mindprint artwork pictures. Off while the community is for parents. */
  mindprintBits: false,
};

/**
 * Spaces share one neutral look (23 Dec 2026: Courtney asked for fewer colours).
 * Kept as a function so per-space colours could come back in one place.
 */
const NEUTRAL = { bg: "#ffffff", ink: "#16181d" };
export function spaceTint(slug: string) {
  void slug;
  return NEUTRAL;
}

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
  { t: "Kindness first.", d: "Every family does it differently. No judging, mocking, slurs or pile-ons." },
  { t: "Respect how they asked to be answered.", d: "If someone asks you to just listen, send care instead of advice." },
  { t: "No diagnosing.", d: "Nobody here diagnoses anyone, child or adult. You can share what helped you." },
  { t: "Some spaces are public.", d: "Anyone can read posts in a public space, even without an account. Each space and the box you write in say whether it’s public. Posts with a content note stay members-only." },
  { t: "Keep kids private.", d: "No children’s full names, photos, schools or locations, yours or anyone else’s. No real names, addresses or workplaces of other adults either." },
  { t: "Adults only.", d: "Everyone here is 18 or over. Nothing sexual, and no moving people to other apps." },
  { t: "Experience, not medical advice.", d: "Share what worked for your family, but don’t tell anyone to start or stop a treatment. No ads, cures or supplements. If you’re worried about a child’s health, talk to a doctor or nurse." },
  { t: "If you’re in danger, get real help.", d: "This is a peer community, not a crisis service. Free, confidential helplines are listed at findahelpline.com." },
];

/** The communities we open with (also created in the database by migration 0400). Shown on the public home page. */
/** Starter spaces that are members-only (more personal topics). Kept in step with migration 20261223000100. */
export const MEMBERS_ONLY_STARTERS = ["neurodivergent-kids", "solo-and-co-parenting", "parents-wellbeing"];

export const STARTER_SPACES = [
  { slug: "colic-and-unsettled-babies", name: "Colic and unsettled babies", about: "Long evenings of crying, what helped, and getting through it." },
  { slug: "baby-and-toddler-sleep", name: "Baby and toddler sleep", about: "Naps, night wakes, early mornings and every sleep approach." },
  { slug: "feeding-and-solids", name: "Feeding and starting solids", about: "Breast, bottle, both, and the messy start of solid food." },
  { slug: "pregnancy-and-newborn", name: "Pregnancy and newborn", about: "From bump to the first few months at home." },
  { slug: "toddler-behaviour", name: "Toddler behaviour", about: "Tantrums, biting, “no!” and the funny bits too." },
  { slug: "neurodivergent-kids", name: "Neurodivergent kids", about: "Parenting autistic, ADHD and other neurodivergent children, diagnosed or not." },
  { slug: "solo-and-co-parenting", name: "Solo and co-parenting", about: "Doing it alone, sharing care and making it work across two homes." },
  { slug: "parents-wellbeing", name: "Parents’ wellbeing", about: "How you’re doing: sleep, stress, relationships and finding yourself again." },
];

/** Shown on every space and post: this is peer support, and where to go when it's urgent. Works in any country. */
export const HEALTH_NOTE = {
  short: "Parents sharing experience, not medical advice.",
  urgent: "If your child seems very unwell or you’re worried, contact your doctor or local health line. In an emergency, call your local emergency number.",
};

/** Shown before posting when the words sound like someone may be at risk. The team is also told. */
export const CARE_PATTERN =
  /\b(suicid\w*|kill (my|him|her)self|end (it all|my life)|self[- ]?harm\w*|cutting myself|don'?t want to (live|be here)|want to die)\b/i;

/** Post tags, like Reddit flair on posts. Optional. */
export const TAGS = [
  { value: "question", label: "Question" },
  { value: "win", label: "Small win" },
  { value: "tip", label: "Tip" },
  { value: "story", label: "Story" },
  { value: "funny", label: "Funny" },
  { value: "vent", label: "Vent" },
] as const;
export const tagLabel = (t: string | null) => TAGS.find((x) => x.value === t)?.label ?? null;

/**
 * Badges recognise what someone gives, never how popular they are.
 * "given" badges are awarded by the team by hand.
 */
export const BADGES: Record<string, { name: string; about: string; given?: boolean; hue: string }> = {
  founding: { name: "Founding member", about: "Joined in the very early days.", hue: "#8c7cff" },
  "first-post": { name: "First post", about: "Shared something for the first time.", hue: "#7cf5d2" },
  "space-starter": { name: "Space starter", about: "Started a space for others.", hue: "#ffc46b" },
  "good-listener": { name: "Good listener", about: "Sent care to 10 people.", hue: "#ff8fb1" },
  "helped-someone": { name: "Helped someone", about: "A reply of theirs helped someone.", hue: "#7cc8ff" },
  helper: { name: "Helper", about: "Ten replies that helped someone.", hue: "#5be0a0" },
  "one-year": { name: "One year here", about: "A member for a year.", given: true, hue: "#c9b8ff" },
  kindness: { name: "Kindness award", about: "Recognised by the team for kindness.", given: true, hue: "#ff9f7a" },
  host: { name: "Host", about: "Helps look after a space.", given: true, hue: "#ffe27a" },
};
