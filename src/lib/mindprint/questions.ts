/**
 * The Mindprint journey. Every question is a spectrum between two ways of being,
 * both described positively. There are no right answers, scores or cut-offs,
 * and nothing here is a screening tool.
 */
export type Dimension =
  | "imagination"
  | "inner"
  | "communication"
  | "memory"
  | "senses"
  | "attention"
  | "curiosity"
  | "social"
  | "processing"
  | "emotions"
  | "creativity"
  | "interests";

export type Question = {
  id: string;
  dimension: Dimension;
  prompt: string;
  left: string;
  right: string;
};

export const DIMENSIONS: { id: Dimension; name: string }[] = [
  { id: "imagination", name: "Imagination" },
  { id: "inner", name: "Inner world" },
  { id: "communication", name: "Communication" },
  { id: "memory", name: "Memory" },
  { id: "senses", name: "Senses" },
  { id: "attention", name: "Attention" },
  { id: "curiosity", name: "Curiosity" },
  { id: "social", name: "Connection" },
  { id: "processing", name: "Thinking style" },
  { id: "emotions", name: "Feelings" },
  { id: "creativity", name: "Creativity" },
  { id: "interests", name: "Interests" },
];

export const QUESTIONS: Question[] = [
  { id: "img-place", dimension: "imagination", prompt: "When you imagine a place you love, you mostly…", left: "know facts about it", right: "see it in detail" },
  { id: "img-voice", dimension: "imagination", prompt: "When you remember a friend's voice, you…", left: "know how it sounds", right: "almost hear it" },
  { id: "img-daydream", dimension: "imagination", prompt: "Your daydreams are mostly…", left: "ideas and plans", right: "vivid scenes" },

  { id: "inn-voice", dimension: "inner", prompt: "When you think, it feels like…", left: "wordless knowing", right: "talking to yourself" },
  { id: "inn-busy", dimension: "inner", prompt: "Your mind on a quiet evening is…", left: "calm and spacious", right: "busy with thoughts" },
  { id: "inn-body", dimension: "inner", prompt: "Noticing hunger, thirst or tiredness is…", left: "easy to miss", right: "very obvious to me" },

  { id: "com-style", dimension: "communication", prompt: "You prefer people to say things…", left: "directly and literally", right: "with hints and nuance" },
  { id: "com-channel", dimension: "communication", prompt: "You express yourself best…", left: "in writing", right: "out loud" },
  { id: "com-small", dimension: "communication", prompt: "Small talk feels…", left: "puzzling or tiring", right: "easy and natural" },

  { id: "mem-past", dimension: "memory", prompt: "Your memories of past events are…", left: "facts I know", right: "relived like a film" },
  { id: "mem-detail", dimension: "memory", prompt: "You tend to remember…", left: "the big picture", right: "tiny details" },
  { id: "mem-faces", dimension: "memory", prompt: "Recognising faces is…", left: "genuinely hard", right: "effortless" },

  { id: "sen-sound", dimension: "senses", prompt: "Background noise in a busy café…", left: "fades away", right: "fills my whole head" },
  { id: "sen-touch", dimension: "senses", prompt: "Clothing textures and labels…", left: "barely register", right: "really matter" },
  { id: "sen-seek", dimension: "senses", prompt: "Strong sensations like loud music or spicy food…", left: "I avoid them", right: "I seek them out" },

  { id: "att-depth", dimension: "attention", prompt: "Your attention tends to…", left: "move across many things", right: "pour into one thing" },
  { id: "att-switch", dimension: "attention", prompt: "Switching tasks suddenly feels…", left: "easy", right: "jarring" },
  { id: "att-time", dimension: "attention", prompt: "When you're absorbed, time…", left: "passes normally", right: "disappears" },

  { id: "cur-why", dimension: "curiosity", prompt: "When something interests you, you…", left: "learn enough", right: "need to know everything" },
  { id: "cur-new", dimension: "curiosity", prompt: "New places and experiences feel…", left: "best in familiar doses", right: "exciting" },
  { id: "cur-question", dimension: "curiosity", prompt: "Big questions about life and the universe…", left: "come and go", right: "are always with me" },

  { id: "soc-energy", dimension: "social", prompt: "Time with people leaves you…", left: "needing quiet to recover", right: "energised" },
  { id: "soc-size", dimension: "social", prompt: "Your ideal company is…", left: "one or two people", right: "a lively group" },
  { id: "soc-quiet", dimension: "social", prompt: "Being together in comfortable silence is…", left: "my favourite", right: "a bit awkward" },

  { id: "pro-pattern", dimension: "processing", prompt: "You understand things best by…", left: "seeing patterns and systems", right: "following stories and examples" },
  { id: "pro-steps", dimension: "processing", prompt: "When learning something new, you…", left: "need the whole picture first", right: "go step by step" },
  { id: "pro-speed", dimension: "processing", prompt: "You process conversations…", left: "later, on reflection", right: "in the moment" },

  { id: "emo-name", dimension: "emotions", prompt: "Naming what you're feeling is…", left: "hard to put into words", right: "easy" },
  { id: "emo-depth", dimension: "emotions", prompt: "Your feelings tend to be…", left: "steady and gentle", right: "big and intense" },
  { id: "emo-others", dimension: "emotions", prompt: "Other people's moods…", left: "are hard to read", right: "soak into me" },

  { id: "cre-make", dimension: "creativity", prompt: "You like to create by…", left: "solving and building", right: "expressing and imagining" },
  { id: "cre-ideas", dimension: "creativity", prompt: "Ideas arrive…", left: "slowly and carefully", right: "in sudden bursts" },
  { id: "cre-rules", dimension: "creativity", prompt: "Rules and structure feel…", left: "comforting", right: "made to be bent" },

  { id: "int-depth", dimension: "interests", prompt: "Your interests are…", left: "a few deep passions", right: "lots of light ones" },
  { id: "int-share", dimension: "interests", prompt: "Talking about your passions with someone who gets it feels…", left: "nice", right: "like coming home" },
  { id: "int-change", dimension: "interests", prompt: "Your interests…", left: "last for years", right: "change often" },
];

export const SCALE_LABELS = [
  "Very much the left",
  "A little the left",
  "In between",
  "A little the right",
  "Very much the right",
];
