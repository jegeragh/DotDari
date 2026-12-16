import { describe, expect, it } from "vitest";

import { MAX_PAIR_CHECK_BATCH, parsePairCheckResponse, validateDariEnglishPairs } from "../server/dari/verification";

const pairs = [
  { id: "row-1", dari: "salam", english: "hello" },
  { id: "row-2", dari: "nan", english: "bread" },
];

describe("optional Dari-English pair check", () => {
  it("accepts bounded unique pairs and rejects duplicate IDs or too many rows", () => {
    expect(validateDariEnglishPairs(pairs)).toEqual(pairs);
    expect(() => validateDariEnglishPairs([{ ...pairs[0] }, { ...pairs[1], id: "row-1" }])).toThrow("unique");
    expect(() => validateDariEnglishPairs(Array.from({ length: MAX_PAIR_CHECK_BATCH + 1 }, (_, index) => ({ ...pairs[0], id: `row-${index}` })))).toThrow(`${MAX_PAIR_CHECK_BATCH}`);
    expect(() => validateDariEnglishPairs([{ ...pairs[0], dari: "x".repeat(161) }])).toThrow(`${MAX_PAIR_CHECK_BATCH}`);
  });

  it("returns match, review, and mismatch results with suggested meanings", () => {
    const output = parsePairCheckResponse(JSON.stringify({ results: [
      { id: "row-1", status: "match", suggestedEnglish: null, note: null },
      { id: "row-2", status: "uncertain", suggestedEnglish: null, note: "The phrase depends on context." },
      { id: "row-3", status: "mismatch", suggestedEnglish: "rice", note: "This usually means rice." },
    ] }), ["row-1", "row-2", "row-3"]);

    expect(output[0].status).toBe("match");
    expect(output[1].status).toBe("uncertain");
    expect(output[2]).toMatchObject({ status: "mismatch", suggestedEnglish: "rice" });
  });

  it("rejects incomplete or malformed results rather than marking them checked", () => {
    expect(() => parsePairCheckResponse(JSON.stringify({ results: [
      { id: "row-1", status: "match", suggestedEnglish: null, note: null },
    ] }), ["row-1", "row-2"])).toThrow("every submitted pair");
    expect(() => parsePairCheckResponse(JSON.stringify({ results: [
      { id: "row-1", status: "certain", suggestedEnglish: null, note: null },
      { id: "row-2", status: "match", suggestedEnglish: null, note: null },
    ] }), ["row-1", "row-2"])).toThrow("incomplete results");
    expect(() => parsePairCheckResponse(JSON.stringify({ results: [
      { id: "row-1", status: "match", suggestedEnglish: null, note: null },
      { id: "row-1", status: "match", suggestedEnglish: null, note: null },
    ] }), ["row-1", "row-2"])).toThrow("every submitted pair");
  });
});
