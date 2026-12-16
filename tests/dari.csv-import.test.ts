import { describe, expect, it } from "vitest";

import { MAX_CSV_IMPORT_CHARS, MAX_CSV_IMPORT_ROWS, parseVocabularyCsv } from "../lib/dari/csv-import";

describe("vocabulary CSV import", () => {
  it("reads the learner's headers, BOM, CRLF, quoted commas, escaped quotes, and notes", () => {
    const csv = [
      "\uFEFFTheme,Persian_Franco,English,Verb_Person,Notes",
      '"Greetings & politeness",salam,"hello, ""friend""",,"Used when greeting, informally"',
      '"Questions & conversation",chetore,"how are you?",,"First line\nsecond line"',
    ].join("\r\n");

    const parsed = parseVocabularyCsv(csv);

    expect(parsed.rows).toHaveLength(2);
    expect(parsed.rows[0]).toMatchObject({ dari: "salam", english: 'hello, "friend"', category: "Greetings", notes: "Used when greeting, informally" });
    expect(parsed.rows[1]).toMatchObject({ dari: "chetore", english: "how are you?", category: "Everyday", notes: "First line\nsecond line" });
    expect(parsed.issues).toEqual([]);
    expect(parsed.duplicates).toBe(0);
  });

  it("maps verb labels, preserves notes, and falls back to Themes for unknown categories", () => {
    const parsed = parseVocabularyCsv([
      "Topic,Franco_Dari,Meaning,Person,Comments",
      "verbs,miram,I go,I,first person present",
      "idioms,delam tang shoda,I miss you,,personal note",
    ].join("\n"));

    expect(parsed.rows[0]).toMatchObject({ category: "Verbs", formLabel: "I", notes: "first person present" });
    expect(parsed.rows[1]).toMatchObject({ category: "Themes", notes: "personal note" });
  });

  it("maps the learner's themes to the existing Numbers, Family, Food, and Travel shelves", () => {
    const parsed = parseVocabularyCsv([
      "Theme,Persian_Franco,English",
      "Numbers,yak,one",
      "Family,madar,mother",
      "Food,nan,bread",
      "Travel,raftan,to go",
    ].join("\n"));

    expect(parsed.rows.map((row) => row.category)).toEqual(["Numbers", "Family", "Food", "Travel"]);
  });

  it("skips incomplete rows and duplicate pairs while reporting skipped-row details", () => {
    const parsed = parseVocabularyCsv([
      "Theme,Persian_Franco,English,Verb_Person,Notes",
      "Food,nan,bread,,",
      "Food,nan,bread,,same pair repeated",
      "Food,,rice,,missing Dari",
      "Food,berenj,rice,,",
    ].join("\n"));

    expect(parsed.rows.map((row) => row.dari)).toEqual(["nan", "berenj"]);
    expect(parsed.duplicates).toBe(1);
    expect(parsed.issues).toEqual([{ line: 4, message: "Missing Dari or English; row skipped.", preview: "rice" }]);
  });

  it("rejects missing required headers, unfinished quotes, oversized files, and oversized row counts", () => {
    expect(() => parseVocabularyCsv("Theme,Persian_Franco\nFood,nan")).toThrow("Dari and English columns");
    expect(() => parseVocabularyCsv('Theme,Persian_Franco,English\nFood,nan,"unfinished')).toThrow("unfinished quoted cell");
    expect(() => parseVocabularyCsv("x".repeat(MAX_CSV_IMPORT_CHARS + 1))).toThrow("too large");
    const tooManyRows = ["Theme,Persian_Franco,English", ...Array.from({ length: MAX_CSV_IMPORT_ROWS + 1 }, (_, index) => `Food,word${index},meaning${index}`)].join("\n");
    expect(() => parseVocabularyCsv(tooManyRows)).toThrow(`${MAX_CSV_IMPORT_ROWS} rows`);
  });
});
