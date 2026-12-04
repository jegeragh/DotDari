import { type ImportCandidate, type WordCategory } from "./types";

function inferCategory(text: string): WordCategory {
  const value = text.toLocaleLowerCase();
  if (/\b(number|numbers|one|two|three|four|five|six|seven|eight|nine|ten|hundred|thousand)\b/.test(value)) return "Numbers";
  if (/\b(verb|verbs|go|come|eat|drink|see|want|need|do|make|take|give|say|speak|know|have)\b/.test(value)) return "Verbs";
  if (/\b(hello|goodbye|greeting|greetings|thank|please|welcome|morning)\b/.test(value)) return "Greetings";
  if (/\b(family|mother|father|sister|brother|son|daughter|aunt|uncle)\b/.test(value)) return "Family";
  if (/\b(food|bread|rice|tea|water|meal|fruit|eat|drink)\b/.test(value)) return "Food";
  if (/\b(travel|bus|taxi|road|street|airport|train|hotel|ticket)\b/.test(value)) return "Travel";
  return "Themes";
}

function splitLine(line: string): [string, string] | null {
  const tabColumns = line.split(/\t+/).map((part) => part.trim()).filter(Boolean);
  if (tabColumns.length >= 2) return [tabColumns[0], tabColumns[1]];
  const cleaned = line.replace(/^\s*(?:[-*•▪◦]|\d+[.)])\s*/, "").replace(/ {2,}/g, " ").trim();
  if (!cleaned || cleaned.length < 3 || /^page\s+\d+/i.test(cleaned)) return null;
  const separators = [/\s+\|\s+/, /\s+[-–—=]\s+/, /\s*;\s*/, /\s*,\s*/, /\s*:\s*/];
  for (const separator of separators) {
    const parts = cleaned.split(separator).map((part) => part.trim()).filter(Boolean);
    if (parts.length >= 2 && parts[0].length <= 90 && parts[1].length <= 140) return [parts[0], parts[1]];
  }
  return null;
}

export function parseWordSuggestions(text: string): ImportCandidate[] {
  const suggestions: ImportCandidate[] = [];
  const seen = new Set<string>();
  text.split(/\r?\n/).forEach((line, index) => {
    const pair = splitLine(line);
    if (!pair) return;
    const [first, second] = pair;
    const key = `${first.toLocaleLowerCase()}::${second.toLocaleLowerCase()}`;
    if (seen.has(key)) return;
    seen.add(key);
    suggestions.push({ id: `import-${index}-${Math.random().toString(36).slice(2, 8)}`, dari: first, english: second, category: inferCategory(`${first} ${second}`), included: true });
  });
  return suggestions;
}

export const parsePastedWords = parseWordSuggestions;
