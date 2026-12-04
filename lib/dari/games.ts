import { CATEGORIES, type ConversationPrompt, type Direction, type GameDefinition, type GameMode, type Question, type Word } from "./types";

export const GAME_MODES: GameDefinition[] = [
  { id: "flashcards", name: "Flip cards", tagline: "Look, turn, remember", detail: "One word, one quiet pause.", minimumWords: 1, kind: "self-grade" },
  { id: "pair-match", name: "Pair match", tagline: "Connect both sides", detail: "Tap a Dari word, then its English meaning.", minimumWords: 2, kind: "match" },
  { id: "four-choices", name: "Four choices", tagline: "Trust your first thought", detail: "Switch the translation direction as you go.", minimumWords: 4, kind: "choice" },
  { id: "recall-type", name: "Recall & type", tagline: "Bring it back yourself", detail: "Type the matching word from memory.", minimumWords: 1, kind: "type" },
  { id: "hear-it", name: "Hear it", tagline: "Listen, then choose", detail: "Hear a bank word, then find its meaning.", minimumWords: 4, kind: "listen" },
  { id: "letter-tiles", name: "Letter tiles", tagline: "Build it in Franco Dari", detail: "Tap letters into the word. Dari only.", minimumWords: 1, kind: "tiles" },
  { id: "odd-one-out", name: "Odd one out", tagline: "Notice the pattern", detail: "Find the word from a different shelf.", minimumWords: 4, kind: "odd" },
  { id: "scene-cue", name: "Scene cue", tagline: "Choose for the moment", detail: "A small everyday cue, drawn from your themes.", minimumWords: 2, kind: "scene" },
  { id: "memory-grid", name: "Memory grid", tagline: "Turn over a pair", detail: "Hold each word in mind while you match.", minimumWords: 2, kind: "memory" },
  { id: "speed-ladder", name: "Speed ladder", tagline: "A bright 45 seconds", detail: "A fresh, mixed-direction mini round.", minimumWords: 4, kind: "speed" },
  { id: "response-choice", name: "Say something back", tagline: "Choose a fitting reply", detail: "Read a Dari question and choose a response that makes sense.", minimumWords: 0, kind: "response" },
];

export function uniqueWords(words: Word[]) {
  const seen = new Set<string>();
  return words.filter((word) => {
    const key = `${word.dari.trim().toLocaleLowerCase()}::${word.english.trim().toLocaleLowerCase()}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function modeReadiness(mode: GameMode, words: Word[], conversationCount = 0) {
  const definition = GAME_MODES.find((item) => item.id === mode)!;
  if (mode === "response-choice") return conversationCount > 0 ? { ready: true, reason: "Ready" } : { ready: false, reason: "Add a Dari question first" };
  const unique = uniqueWords(words);
  if (unique.length < definition.minimumWords) return { ready: false, reason: `Add ${definition.minimumWords - unique.length} more ${definition.minimumWords - unique.length === 1 ? "word" : "words"}` };
  if (mode === "odd-one-out") {
    const hasGroupAndOutlier = CATEGORIES.some((category) => unique.filter((word) => word.category === category).length >= 3 && unique.some((word) => word.category !== category));
    if (!hasGroupAndOutlier) return { ready: false, reason: "Add words across two categories" };
  }
  if (mode === "letter-tiles" && !unique.some((word) => word.dari.replace(/\s/g, "").length >= 3)) {
    return { ready: false, reason: "Add a Dari word with 3+ letters" };
  }
  return { ready: true, reason: "Ready" };
}

function shuffle<T>(items: T[], random: () => number): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function pick<T>(items: T[], random: () => number): T {
  return items[Math.floor(random() * items.length)];
}

function directionFor(mode: GameMode, index: number, random: () => number): Direction {
  if (mode === "letter-tiles") return "dari-only";
  if (mode === "hear-it") return "dari-to-english";
  if (["flashcards", "four-choices", "recall-type", "speed-ladder"].includes(mode)) {
    return index % 2 === 0 ? "english-to-dari" : "dari-to-english";
  }
  if (mode === "scene-cue") return "english-to-dari";
  return random() < 0.5 ? "english-to-dari" : "dari-to-english";
}

function answerFor(word: Word, direction: Direction): { prompt: string; answer: string } {
  if (direction === "english-to-dari") return { prompt: word.english, answer: word.dari };
  if (direction === "dari-to-english") return { prompt: word.dari, answer: word.english };
  return { prompt: word.dari, answer: word.dari };
}

function getChoices(correct: string, words: Word[], direction: Direction, random: () => number): string[] {
  const targetField = direction === "dari-to-english" ? "english" : "dari";
  const pool = [...new Set(words.map((word) => word[targetField]).filter((value) => value !== correct))];
  return shuffle([correct, ...shuffle(pool, random).slice(0, 3)], random);
}

function scrambleLetters(text: string, random: () => number) {
  const chars = [...text.toLowerCase().replace(/\s+/g, "")];
  let tiles = shuffle(chars, random);
  if (tiles.join("") === chars.join("") && chars.length > 1) tiles = [...tiles.slice(1), tiles[0]];
  return tiles;
}

function createQuestion(mode: GameMode, word: Word, words: Word[], index: number, random: () => number, id: string): Question {
  const direction = directionFor(mode, index, random);
  const pair = answerFor(word, direction);
  const question: Question = { id, word, direction, ...pair };
  if (["four-choices", "hear-it", "scene-cue", "speed-ladder"].includes(mode)) {
    question.choices = getChoices(pair.answer, words, direction, random);
  }
  if (mode === "letter-tiles") question.scrambled = scrambleLetters(word.dari, random);
  if (mode === "scene-cue") {
    const cue: Record<string, string> = {
      Food: "At the table",
      Travel: "On the way",
      Family: "At home",
      Greetings: "When you meet someone",
      Numbers: "Counting something",
      Verbs: "Something you do",
      Everyday: "In an ordinary moment",
      Themes: "In your own word list",
    };
    question.categoryCue = cue[word.category];
  }
  return question;
}

export function buildRound(mode: GameMode, rawWords: Word[], size = 6, random: () => number = Math.random): Question[] {
  const words = uniqueWords(rawWords);
  if (!modeReadiness(mode, words).ready || !words.length) return [];
  let pool = words;
  if (mode === "odd-one-out") {
    const groupCategory = CATEGORIES.find((category) => words.filter((word) => word.category === category).length >= 3 && words.some((word) => word.category !== category));
    if (groupCategory) pool = words.filter((word) => word.category === groupCategory);
  }
  if (mode === "letter-tiles") pool = words.filter((word) => word.dari.replace(/\s/g, "").length >= 3);
  const shuffled = shuffle(pool, random);
  return Array.from({ length: size }, (_, index) => {
    const word = shuffled[index % shuffled.length];
    const questionId = `${mode}-${word.id}-${Date.now().toString(36)}-${Math.floor(random() * 0xffffff).toString(36)}`;
    return createQuestion(mode, word, words, index, random, questionId);
  });
}

export type OddOneQuestion = { category: string; words: Word[]; outsider: Word };

export type ResponseChoiceQuestion = { id: string; prompt: string; englishHint: string; choices: string[]; answer: string };

export function buildResponseRound(prompts: ConversationPrompt[], size = 6, random: () => number = Math.random): ResponseChoiceQuestion[] {
  if (!prompts.length) return [];
  const shuffled = shuffle(prompts, random);
  return Array.from({ length: size }, (_, index) => {
    const prompt = shuffled[index % shuffled.length];
    return {
      id: `${prompt.id}-${index}-${Math.floor(random() * 0xffffff).toString(36)}`,
      prompt: prompt.questionDari,
      englishHint: prompt.englishHint,
      choices: shuffle(prompt.responses, random),
      answer: prompt.correctResponse,
    };
  });
}

export function buildOddOne(words: Word[], random: () => number = Math.random): OddOneQuestion | null {
  const unique = uniqueWords(words);
  const category = CATEGORIES.find((value) => unique.filter((word) => word.category === value).length >= 3 && unique.some((word) => word.category !== value));
  if (!category) return null;
  const inside = shuffle(unique.filter((word) => word.category === category), random).slice(0, 3);
  const outsider = pick(unique.filter((word) => word.category !== category), random);
  return { category, words: shuffle([...inside, outsider], random), outsider };
}
