/**
 * Sample members and conversations for the member-area preview.
 * Everything here is invented for the design preview and is labelled as such on screen.
 * When accounts open, these come from Supabase instead.
 */
import { QUESTIONS } from "@/lib/mindprint/questions";
import type { Answers } from "@/lib/mindprint/engine";

/** Stable made-up answers per pseudonym, so each sample person has their own Mindprint. */
export function sampleAnswers(seed: string): Answers {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  const out: Answers = {};
  for (const q of QUESTIONS) {
    h = Math.imul(h ^ (h >>> 13), 0x5bd1e995) >>> 0;
    out[q.id] = h % 5;
  }
  return out;
}

export type ReplyWish = "just-listen" | "ideas" | "reassurance" | "anything";
export const REPLY_WISHES: { value: ReplyWish; label: string }[] = [
  { value: "just-listen", label: "Just listen" },
  { value: "reassurance", label: "Reassurance" },
  { value: "ideas", label: "Ideas welcome" },
  { value: "anything", label: "Happy to chat" },
];

export type Post = { id: string; who: string; when: string; wish: ReplyWish; text: string; replies: { who: string; text: string }[] };

/** How busy a Wavelength is, in words rather than numbers, so nobody is ranked. */
export type Activity = "busy" | "growing" | "small";
export const ACTIVITY_LABEL: Record<Activity, string> = {
  busy: "Busy · new posts most days",
  growing: "Growing · a few posts a week",
  small: "Small and quiet",
};

export type Wavelength = {
  slug: string;
  activity: Activity;
  keywords: string;
  /** Spaces about a diagnosis or identity are never suggested automatically; people find them themselves. */
  aboutALabel?: boolean;
  name: string;
  about: string;
  host: string;
  rule: string;
  joined: boolean;
  newCount: number;
  posts: Post[];
};

export const ME = {
  name: "Sky",
  founding: 12,
  headline: "A quiet mind that notices everything.",
  sharing: ["aphantasia", "monotropism"],
  interests: "birds, maps, old radios",
};

export const WAVELENGTHS: Wavelength[] = [
  {
    slug: "aphantasia-and-art",
    activity: "busy",
    keywords: "aphantasia drawing painting art faces imagery picture visualise create",
    name: "Aphantasia & art",
    about: "Making things when your mind's eye is dark.",
    host: "Hosted by the Mindprint team",
    rule: "Be kind. No advice unless someone asks for it.",
    joined: true,
    newCount: 2,
    posts: [
      {
        id: "p1",
        who: "Moth",
        when: "Tuesday",
        wish: "just-listen",
        text: "I finally finished a painting without any reference photo. I can't see it in my head, but my hands seemed to know.",
        replies: [
          { who: "Juniper", text: "That gives me goosebumps. Thank you for sharing it." },
          { who: "Wren", text: "Sitting with you in this happy moment." },
        ],
      },
      {
        id: "p2",
        who: "Juniper",
        when: "Thursday",
        wish: "ideas",
        text: "How do you all draw faces? I lose them the moment I look away.",
        replies: [
          { who: "Moth", text: "I describe the face to myself in words first: long nose, low eyebrows, soft chin. Then I draw the list." },
        ],
      },
    ],
  },
  {
    slug: "low-effort-food",
    activity: "growing",
    keywords: "food cooking recipes meals eating safe foods texture sensory burnout executive function energy kitchen",
    name: "Low-effort food",
    about: "Eating when cooking feels like too much, for whatever reason. Safe foods welcome.",
    host: "Hosted by the Mindprint team",
    rule: "Every kitchen counts, including the same meal every day.",
    joined: true,
    newCount: 0,
    posts: [
      {
        id: "p3",
        who: "Pip",
        when: "Monday",
        wish: "anything",
        text: "One-pan rule: if it needs more than one pan, it's a weekend recipe. What's your best one-pan dinner?",
        replies: [{ who: "Sky", text: "Tray of roasted vegetables with a tin of chickpeas. Ten minutes of effort, forty minutes of forgetting." }],
      },
    ],
  },
  {
    slug: "quiet-corner",
    activity: "small",
    keywords: "quiet calm rest company presence lonely tired",
    name: "Quiet corner",
    about: "Just being here. No posting needed.",
    host: "Hosted by the Mindprint team",
    rule: "You never have to say anything here.",
    joined: true,
    newCount: 0,
    posts: [
      {
        id: "p4",
        who: "Wren",
        when: "Yesterday",
        wish: "just-listen",
        text: "Long week. Not looking for anything, just glad this space exists.",
        replies: [],
      },
    ],
  },
  {
    slug: "monotropism",
    activity: "growing",
    keywords: "monotropism special interests deep focus info dumping tunnels autism",
    name: "Monotropism",
    about: "Deep interests and attention tunnels.",
    host: "Hosted by the Mindprint team",
    rule: "Info-dumping is welcome here.",
    joined: false,
    newCount: 0,
    posts: [
      {
        id: "p5",
        who: "Atlas",
        when: "Wednesday",
        wish: "anything",
        text: "Current tunnel: the history of lighthouse lenses. Tell me yours, I promise to ask follow-up questions.",
        replies: [],
      },
    ],
  },
  {
    slug: "body-signals",
    activity: "growing",
    keywords: "interoception hunger hungry thirst thirsty toilet tired body signals forget eat eating drink noticing alexithymia",
    name: "Body signals",
    about: "Not noticing hunger, thirst, tiredness or needing the loo until it's urgent, and what helps.",
    host: "Hosted by the Mindprint team",
    rule: "No body-shaming and no diet talk.",
    joined: false,
    newCount: 0,
    posts: [{ id: "p8", who: "Pip", when: "Thursday", wish: "ideas", text: "I only realise I'm hungry once I'm shaky and cross. Phone alarms help a bit. What works for you?", replies: [] }],
  },
  {
    slug: "late-diagnosed",
    aboutALabel: true,
    activity: "busy",
    keywords: "late diagnosis diagnosed adult autism adhd identity finding out 30s 40s self-identified",
    name: "Found out later",
    about: "Discovering you're neurodivergent as an adult, diagnosed or self-identified.",
    host: "Hosted by the Mindprint team",
    rule: "Every path to finding out is valid.",
    joined: false,
    newCount: 0,
    posts: [{ id: "p6", who: "Atlas", when: "Friday", wish: "anything", text: "Six months since I worked it out. Rewatching my whole life with subtitles on.", replies: [] }],
  },
  {
    slug: "sensory-friendly-living",
    activity: "busy",
    keywords: "sensory noise sound light clothes textures overload home misophonia sensitivity",
    name: "Sensory-friendly living",
    about: "Homes, clothes, gear and routines that go easy on your senses.",
    host: "Hosted by the Mindprint team",
    rule: "Share what works for you, without telling others what they should use.",
    joined: false,
    newCount: 0,
    posts: [{ id: "p7", who: "Wren", when: "Today", wish: "ideas", text: "Looking for a bedside lamp that dims really low without flickering.", replies: [] }],
  },
];

export type Letter = { from: "me" | "them"; when: string; text: string };
export type MindTwin = {
  slug: string;
  name: string;
  pace: string;
  shared: string[];
  interests: string;
  letters: Letter[];
  unread: boolean;
};

export const TWINS: MindTwin[] = [
  {
    slug: "river",
    name: "River",
    pace: "Slow letters · about one a week",
    shared: ["Aphantasia", "Monotropism", "Birds"],
    interests: "birds, rivers, field guides",
    unread: true,
    letters: [
      { from: "me", when: "Last Sunday", text: "Hello River. Thank you for writing. I'm a slow replier, so I hope that's okay. Lately I've been learning bird calls because I can't picture the birds, but I can remember the sounds." },
      { from: "them", when: "Sunday", text: "I saw a heron land on the river bank this morning and spent forty minutes reading about how they hunt. Does that happen to you too, where one small thing turns into a whole afternoon?" },
    ],
  },
];

export const TODAY_QUESTION = { prompt: "Does Tuesday have a colour?", options: ["Yes, obviously", "What? No", "Only some days"] };
