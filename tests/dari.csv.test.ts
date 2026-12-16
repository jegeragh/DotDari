import { describe, expect, it } from "vitest";
import { makeWordsCsv } from "../lib/dari/csv";

const word = { id: "w1", dari: "salam", english: 'hello, "friend"', category: "Greetings" as const, addedAt: 0, attempts: 2, correct: 1 };

describe("word bank CSV", () => {
  it("exports Franco Dari, English, category, and escaped progress columns", () => {
    const csv = makeWordsCsv([word]);
    expect(csv.startsWith("\uFEFF\"Franco Dari\",\"English meaning\"")).toBe(true);
    expect(csv).toContain('"salam","hello, ""friend""","Greetings"');
    expect(csv).toContain('"2","1"');
  });

  it("exports optional Persian-script spellings, linked verb-form metadata, and notes", () => {
    const csv = makeWordsCsv([{ ...word, persianScript: "می‌روم", conjugationGroup: "verb-1", formLabel: "I", notes: 'Say "hello" here' }]);
    expect(csv).toContain('"Persian script","Conjugation group","Form label","Notes"');
    expect(csv).toContain('"می‌روم","verb-1","I","Say ""hello"" here"');
  });
});
