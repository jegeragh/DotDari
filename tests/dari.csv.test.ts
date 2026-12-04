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
});
