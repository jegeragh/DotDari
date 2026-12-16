export const CATEGORIES = [
  "Numbers",
  "Verbs",
  "Greetings",
  "Family",
  "Food",
  "Travel",
  "Everyday",
  "Themes",
] as const;

export type WordCategory = (typeof CATEGORIES)[number];

export type Word = {
  id: string;
  dari: string;
  english: string;
  persianScript?: string;
  conjugationGroup?: string;
  formLabel?: string;
  notes?: string;
  category: WordCategory;
  addedAt: number;
  attempts: number;
  correct: number;
  lastReviewedAt?: number;
};

export type ConversationPrompt = {
  id: string;
  questionDari: string;
  englishHint: string;
  responses: string[];
  correctResponse: string;
  addedAt: number;
};

export type GameMode =
  | "flashcards"
  | "pair-match"
  | "four-choices"
  | "recall-type"
  | "hear-it"
  | "letter-tiles"
  | "odd-one-out"
  | "scene-cue"
  | "memory-grid"
  | "speed-ladder"
  | "response-choice";

export type GameDefinition = {
  id: GameMode;
  name: string;
  tagline: string;
  detail: string;
  minimumWords: number;
  kind: "self-grade" | "match" | "choice" | "type" | "listen" | "tiles" | "odd" | "scene" | "memory" | "speed" | "response";
};

export type Direction = "english-to-dari" | "dari-to-english" | "dari-only";

export type Question = {
  id: string;
  word: Word;
  direction: Direction;
  prompt: string;
  answer: string;
  choices?: string[];
  scrambled?: string[];
  categoryCue?: string;
};

export type ImportCandidate = {
  id: string;
  dari: string;
  english: string;
  persianScript?: string;
  conjugationGroup?: string;
  formLabel?: string;
  notes?: string;
  category: WordCategory;
  included: boolean;
};

export type AppData = {
  words: Word[];
  conversationPrompts: ConversationPrompt[];
  totalAnswers: number;
  totalCorrect: number;
  sessions: number;
  streak: number;
  lastStudyDate: string | null;
  speechEnabled: boolean;
  speechLocale: "prs-AF" | "fa-AF";
};

export const INITIAL_APP_DATA: AppData = {
  words: [],
  conversationPrompts: [],
  totalAnswers: 0,
  totalCorrect: 0,
  sessions: 0,
  streak: 0,
  lastStudyDate: null,
  speechEnabled: true,
  speechLocale: "prs-AF",
};

export function localDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
