import { describe, expect, it } from "vitest";

import { MAX_ENRICHMENT_LINES, MAX_ENRICHMENT_TEXT_LENGTH, parseEnrichmentResponse, validateEnrichmentText } from "../server/dari/enrichment";

const verbForms = [
  ["man miravam", "من می‌روم", "I go", "I"],
  ["to miravi", "تو می‌روی", "you go", "you (singular)"],
  ["u miravad", "او می‌رود", "he goes", "he"],
  ["u miravad", "او می‌رود", "she goes", "she"],
  ["ma miravim", "ما می‌رویم", "we go", "we"],
  ["shoma miravid", "شما می‌روید", "you go", "you (plural/formal)"],
  ["anha miravand", "آنها می‌روند", "they go", "they"],
].map(([francoDari, persianScript, english, formLabel]) => ({ francoDari, persianScript, english, formLabel }));

describe("AI word enrichment response validation", () => {
  it("turns a six-person verb paradigm into linked, reviewable word rows", () => {
    const rows = parseEnrichmentResponse(JSON.stringify({ entries: [{ kind: "verb", category: "Verbs", forms: verbForms }] }), "test-run");

    expect(rows).toHaveLength(7);
    expect(rows.map((row) => row.english)).toEqual(["I go", "you go", "he goes", "she goes", "we go", "you go", "they go"]);
    expect(rows.map((row) => row.persianScript)).toEqual(verbForms.map((form) => form.persianScript));
    expect(new Set(rows.map((row) => row.conjugationGroup))).toEqual(new Set(["test-run-0"]));
    expect(rows.every((row) => row.included && row.category === "Verbs")).toBe(true);
  });

  it("accepts a plain word translation without creating a conjugation group", () => {
    const rows = parseEnrichmentResponse(JSON.stringify({ entries: [{
      kind: "word",
      category: "Greetings",
      forms: [{ francoDari: "salam", persianScript: "سلام", english: "hello", formLabel: null }],
    }] }), "word-run");

    expect(rows).toEqual([expect.objectContaining({ dari: "salam", persianScript: "سلام", english: "hello", category: "Greetings", included: true })]);
    expect(rows[0].conjugationGroup).toBeUndefined();
  });

  it("rejects incomplete verb sets and malformed JSON instead of saving partial results", () => {
    expect(() => parseEnrichmentResponse(JSON.stringify({ entries: [{ kind: "verb", category: "Verbs", forms: verbForms.slice(0, 6) }] }))).toThrow("he/she rows");
    expect(() => parseEnrichmentResponse("not JSON")).toThrow("no usable suggestions");
  });

  it("enforces request length and line limits before any service call", () => {
    expect(validateEnrichmentText("  سلام  ")).toBe("سلام");
    expect(() => validateEnrichmentText(" ")).toThrow("Enter a word");
    expect(() => validateEnrichmentText("x".repeat(MAX_ENRICHMENT_TEXT_LENGTH + 1))).toThrow("characters");
    expect(() => validateEnrichmentText(Array.from({ length: MAX_ENRICHMENT_LINES + 1 }, (_, i) => `line ${i}`).join("\n"))).toThrow("lines or fewer");
  });
});
