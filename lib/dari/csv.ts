import type { Word } from "./types";

function csvCell(value: string) {
  return `"${value.replace(/"/g, '""')}"`;
}

export function makeWordsCsv(words: Word[]) {
  const header = ["Franco Dari", "English meaning", "Category", "Added", "Practice attempts", "Correct answers", "Persian script", "Conjugation group", "Form label", "Notes"];
  const lines = [header, ...words.map((word) => [word.dari, word.english, word.category, new Date(word.addedAt).toISOString(), String(word.attempts), String(word.correct), word.persianScript ?? "", word.conjugationGroup ?? "", word.formLabel ?? "", word.notes ?? ""] )];
  return `\uFEFF${lines.map((row) => row.map((cell) => csvCell(String(cell))).join(",")).join("\r\n")}`;
}
