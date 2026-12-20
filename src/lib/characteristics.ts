import type { EvidenceStatus } from "./evidence";

export type Source = {
  title: string;
  authors: string;
  journal: string;
  year: number;
  doi?: string;
  checks: string[];
};

export type Characteristic = {
  slug: string;
  name: string;
  area: string;
  evidence: EvidenceStatus;
  /** One-line hook used on cards and the homepage. */
  question?: string;
  summary: string;
  /** Kept for a possible future review; pages currently say "not expert-reviewed" (no reviewer planned). */
  reviewStatus: "in-progress" | "reviewed";
  contentNote?: string;
  experiences?: string[];
  sources?: Source[];
  related?: string[];
  activity?: "imagery";
  published: boolean;
};

/**
 * Launch library. Only fully written pages are published; the rest are listed
 * as "coming soon" so the library shows its shape without thin content.
 * Evidence placements are written by the Mindprint team from the linked research. Not expert-reviewed.
 */
export const CHARACTERISTICS: Characteristic[] = [
  {
    slug: "aphantasia",
    name: "Aphantasia",
    area: "Imagination",
    evidence: "research",
    question: "Close your eyes and picture an apple. What do you see?",
    summary:
      "Some people can picture things vividly in their mind's eye. People with aphantasia see little or nothing at all, and often only discover this as adults.",
    reviewStatus: "in-progress",
    experiences: [
      "When people said 'picture a beach', I thought it was a figure of speech.",
      "I know what my partner looks like. I just can't see their face when they're not here.",
      "I think in facts and feelings, not pictures. It works well for me.",
    ],
    sources: [
      {
        title: "Lives without imagery: congenital aphantasia",
        authors: "Zeman, Dewar and Della Sala",
        journal: "Cortex",
        year: 2015,
        doi: "10.1016/j.cortex.2015.05.019",
        checks: ["Peer-reviewed"],
      },
      {
        title: "The blind mind: no sensory visual imagery in aphantasia",
        authors: "Keogh and Pearson",
        journal: "Cortex",
        year: 2018,
        doi: "10.1016/j.cortex.2017.10.012",
        checks: ["Peer-reviewed"],
      },
      {
        title:
          "A cognitive profile of multi-sensory imagery, memory and dreaming in aphantasia",
        authors: "Dawes and colleagues",
        journal: "Scientific Reports",
        year: 2020,
        doi: "10.1038/s41598-020-65705-7",
        checks: ["Peer-reviewed", "Open access"],
      },
    ],
    related: ["hyperphantasia", "anendophasia", "memory-differences", "conceptual-thinking"],
    activity: "imagery",
    published: true,
  },
  { slug: "hyperphantasia", name: "Hyperphantasia", area: "Imagination", evidence: "emerging", summary: "Mental imagery as vivid as real seeing.", reviewStatus: "in-progress", published: false },
  { slug: "anendophasia", name: "Anendophasia", area: "Inner experience", evidence: "emerging", question: "When you read this sentence, do you hear a voice?", summary: "Thinking without an inner voice.", reviewStatus: "in-progress", published: false },
  { slug: "synesthesia", name: "Synesthesia", area: "Senses", evidence: "research", question: "Does Tuesday have a colour? Does a C sharp?", summary: "When one sense automatically brings another with it.", reviewStatus: "in-progress", published: false },
  { slug: "alexithymia", name: "Alexithymia", area: "Emotions", evidence: "research", summary: "Finding it hard to identify and name your own feelings.", reviewStatus: "in-progress", published: false },
  { slug: "monotropism", name: "Monotropism", area: "Attention", evidence: "community", question: "Does your attention pour into one thing until the world disappears?", summary: "Attention that flows deeply into a few things at a time.", reviewStatus: "in-progress", published: false },
  { slug: "misophonia", name: "Misophonia", area: "Senses", evidence: "emerging", question: "Can someone chewing nearby fill you with sudden rage?", summary: "Strong reactions to specific everyday sounds.", reviewStatus: "in-progress", published: false },
  { slug: "prosopagnosia", name: "Prosopagnosia", area: "Perception", evidence: "research", question: "Do you recognise people by their voice or walk, not their face?", summary: "Difficulty recognising faces.", reviewStatus: "in-progress", published: false },
  { slug: "interoception", name: "Interoception", area: "Senses", evidence: "research", summary: "How you sense hunger, thirst, heartbeat and other signals from inside your body.", reviewStatus: "in-progress", published: false },
  { slug: "sensory-sensitivity", name: "Sensory sensitivity", area: "Senses", evidence: "everyday", summary: "Noticing light, sound, touch or smell more strongly than others.", reviewStatus: "in-progress", published: false },
  { slug: "autism", name: "Autism", area: "Neurotypes", evidence: "clinical", summary: "A lifelong difference in how people communicate, sense and experience the world.", reviewStatus: "in-progress", published: false },
  { slug: "adhd", name: "ADHD", area: "Neurotypes", evidence: "clinical", summary: "A lifelong difference in attention, activity and how the brain manages focus.", reviewStatus: "in-progress", published: false },
  { slug: "trauma-and-neurodivergence", name: "Trauma and neurodivergence", area: "Wellbeing", evidence: "research", summary: "How difficult experiences and neurodivergence can overlap and be mistaken for each other.", reviewStatus: "in-progress", contentNote: "This page talks about trauma in general terms, without graphic detail.", published: false },
  { slug: "memory-differences", name: "Memory differences", area: "Memory", evidence: "everyday", summary: "The many ways people remember events, facts and places.", reviewStatus: "in-progress", published: false },
  { slug: "conceptual-thinking", name: "Conceptual thinking", area: "Thinking", evidence: "everyday", summary: "Thinking in ideas, patterns and relationships rather than pictures.", reviewStatus: "in-progress", published: false },
];

export function getCharacteristic(slug: string) {
  return CHARACTERISTICS.find((c) => c.slug === slug);
}

export const HOMEPAGE_QUESTIONS = [
  { slug: "aphantasia", topic: "Aphantasia and hyperphantasia" },
  { slug: "anendophasia", topic: "Inner speech and anendophasia" },
  { slug: "synesthesia", topic: "Synesthesia" },
  { slug: "misophonia", topic: "Misophonia" },
  { slug: "prosopagnosia", topic: "Prosopagnosia" },
  { slug: "monotropism", topic: "Monotropism" },
];
