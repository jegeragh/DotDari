import { describe, expect, it } from "vitest";
import { buildOddOne, buildResponseRound, buildRound, GAME_MODES, modeReadiness } from "../lib/dari/games";
import type { ConversationPrompt, Word } from "../lib/dari/types";

const words: Word[] = [
  { id: "1", dari: "yak", english: "one", category: "Numbers", addedAt: 1, attempts: 0, correct: 0 },
  { id: "2", dari: "do", english: "two", category: "Numbers", addedAt: 2, attempts: 0, correct: 0 },
  { id: "3", dari: "se", english: "three", category: "Numbers", addedAt: 3, attempts: 0, correct: 0 },
  { id: "4", dari: "nan", english: "bread", category: "Food", addedAt: 4, attempts: 0, correct: 0 },
];

describe("vocabulary-derived games", () => {
  it("starts with all ten modes present and no playable words", () => {
    expect(GAME_MODES).toHaveLength(11);
    expect(modeReadiness("flashcards", []).ready).toBe(false);
    expect(buildRound("flashcards", [])).toEqual([]);
  });

  it("alternates both translation directions in fresh, bank-only choice rounds", () => {
    let seed = 0.2;
    const random = () => { seed = (seed + 0.19) % 1; return seed; };
    const round = buildRound("four-choices", words, 4, random);
    expect(round).toHaveLength(4);
    expect(round.map((item) => item.direction)).toEqual(["english-to-dari", "dari-to-english", "english-to-dari", "dari-to-english"]);
    for (const question of round) {
      expect(words.some((word) => word.id === question.word.id)).toBe(true);
      expect(question.choices).toContain(question.answer);
      const knownAnswers = new Set(words.map((word) => question.direction === "dari-to-english" ? word.english : word.dari));
      expect(question.choices?.every((choice) => knownAnswers.has(choice))).toBe(true);
    }
  });

  it("keeps Franco Dari tile puzzles fully in Dari and uses only letters from that word", () => {
    const round = buildRound("letter-tiles", words, 2, () => 0.2);
    expect(round.every((question) => question.direction === "dari-only")).toBe(true);
    for (const question of round) expect(question.scrambled?.sort()).toEqual([...question.word.dari.replace(/\s/g, "")].sort());
  });

  it("only makes odd-one-out playable when a category has three words and an outsider", () => {
    expect(modeReadiness("odd-one-out", words).ready).toBe(true);
    const odd = buildOddOne(words, () => 0.1);
    expect(odd?.words).toHaveLength(4);
    expect(odd?.outsider.category).not.toBe(odd?.category);
  });

  it("builds four-choice Dari replies only from user-authored conversation prompts", () => {
    const prompt: ConversationPrompt = {
      id: "q1", questionDari: "prompt in franco dari", englishHint: "optional hint",
      responses: ["reply one", "reply two", "reply three", "reply four"],
      correctResponse: "reply three", addedAt: 1,
    };
    expect(modeReadiness("response-choice", [], 0).ready).toBe(false);
    expect(modeReadiness("response-choice", [], 1).ready).toBe(true);
    const round = buildResponseRound([prompt], 3, () => 0.2);
    expect(round).toHaveLength(3);
    for (const question of round) {
      expect(question.prompt).toBe(prompt.questionDari);
      expect(question.choices).toHaveLength(4);
      expect(question.choices).toContain(prompt.correctResponse);
      expect(question.choices.sort()).toEqual([...prompt.responses].sort());
    }
  });
});
