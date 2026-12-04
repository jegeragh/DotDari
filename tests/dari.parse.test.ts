import { describe, expect, it } from "vitest";
import { parseWordSuggestions } from "../lib/dari/parse";

describe("word-sheet pair parsing", () => {
  it("parses dash, tab, and comma separated pairs while skipping headings and duplicates", () => {
    const rows = parseWordSuggestions("My Dari words\nsalam — hello\nsalam — hello\nnan\tbread\n1,one\nPage 2");
    expect(rows.map(({ dari, english }) => [dari, english])).toEqual([["salam", "hello"], ["nan", "bread"], ["1", "one"]]);
    expect(rows.find((row) => row.dari === "1")?.category).toBe("Numbers");
  });

  it("returns no suggestions for text with no clear pair separators", () => {
    expect(parseWordSuggestions("My word sheet\nMore notes\nPage 1")).toEqual([]);
  });
});
