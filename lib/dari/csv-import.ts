import type { ImportCandidate, WordCategory } from "./types";

export const MAX_CSV_IMPORT_CHARS = 1_000_000;
export const MAX_CSV_IMPORT_ROWS = 500;

export type CsvImportIssue = {
  line: number;
  message: string;
  preview: string;
};

export type ParsedVocabularyCsv = {
  rows: ImportCandidate[];
  issues: CsvImportIssue[];
  duplicates: number;
  sourceRows: number;
};

type CsvRecord = { cells: string[]; line: number };

function readCsvRecords(input: string): CsvRecord[] {
  const text = input.replace(/^\uFEFF/, "");
  const records: CsvRecord[] = [];
  let cells: string[] = [];
  let cell = "";
  let quoted = false;
  let line = 1;
  let recordLine = 1;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];

    if (quoted) {
      if (char === '"' && text[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        cell += char;
        if (char === "\n") line += 1;
      }
      continue;
    }

    if (char === '"' && cell.length === 0) {
      quoted = true;
    } else if (char === ",") {
      cells.push(cell.trim());
      cell = "";
    } else if (char === "\r" || char === "\n") {
      cells.push(cell.trim());
      if (cells.some((value) => value.length > 0)) records.push({ cells, line: recordLine });
      cells = [];
      cell = "";
      if (char === "\r" && text[index + 1] === "\n") index += 1;
      line += 1;
      recordLine = line;
    } else {
      cell += char;
    }
  }

  if (quoted) throw new Error("This CSV has an unfinished quoted cell. Re-export it as a CSV and try again.");
  if (cell.length || cells.length) {
    cells.push(cell.trim());
    if (cells.some((value) => value.length > 0)) records.push({ cells, line: recordLine });
  }
  return records;
}

function normalizeHeader(value: string) {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase().replace(/[^a-z0-9]/g, "");
}

function findColumn(headers: string[], accepted: string[]) {
  const normalized = new Set(accepted);
  return headers.findIndex((header) => normalized.has(normalizeHeader(header)));
}

export function mapCsvTheme(theme: string): WordCategory {
  const value = theme.trim().toLocaleLowerCase();
  if (/number|numeral|count/.test(value)) return "Numbers";
  if (/verb|action|conjugat/.test(value)) return "Verbs";
  if (/greet|polite|courtes|thank|salut/.test(value)) return "Greetings";
  if (/family|kinship|relative/.test(value)) return "Family";
  if (/food|drink|meal|cook|fruit/.test(value)) return "Food";
  if (/travel|transport|direction|airport|road|place/.test(value)) return "Travel";
  if (/question|conversation|everyday|daily|common/.test(value)) return "Everyday";
  return "Themes";
}

function cellAt(record: CsvRecord, column: number) {
  return column >= 0 ? (record.cells[column] ?? "").trim() : "";
}

function previewOf(record: CsvRecord, dariColumn: number, englishColumn: number) {
  return [cellAt(record, dariColumn), cellAt(record, englishColumn)].filter(Boolean).join(" — ").slice(0, 100);
}

export function parseVocabularyCsv(input: string): ParsedVocabularyCsv {
  if (input.length > MAX_CSV_IMPORT_CHARS) {
    throw new Error(`This CSV is too large. Choose a file under ${Math.round(MAX_CSV_IMPORT_CHARS / 1_000_000)} MB.`);
  }
  const records = readCsvRecords(input);
  if (records.length < 2) throw new Error("This CSV needs a header row and at least one vocabulary row.");

  const headerRecord = records[0];
  const headers = headerRecord.cells;
  const dariColumn = findColumn(headers, ["persianfranco", "francodari", "darifranco", "dariword", "dari", "word"]);
  const englishColumn = findColumn(headers, ["english", "englishmeaning", "meaning", "translation"]);
  if (dariColumn < 0 || englishColumn < 0) {
    throw new Error("I couldn’t find the Dari and English columns. Use headers like Persian_Franco and English.");
  }

  const themeColumn = findColumn(headers, ["theme", "category", "topic", "shelf"]);
  const personColumn = findColumn(headers, ["verbperson", "formlabel", "person", "conjugationperson"]);
  const notesColumn = findColumn(headers, ["notes", "note", "comments", "comment"]);
  const rows: ImportCandidate[] = [];
  const issues: CsvImportIssue[] = [];
  const seen = new Set<string>();
  let duplicates = 0;
  let sourceRows = 0;

  for (const record of records.slice(1)) {
    sourceRows += 1;
    if (sourceRows > MAX_CSV_IMPORT_ROWS) {
      throw new Error(`This CSV has more than ${MAX_CSV_IMPORT_ROWS} rows. Split it into smaller files and import them one at a time.`);
    }

    const dari = cellAt(record, dariColumn);
    const english = cellAt(record, englishColumn);
    if (!dari || !english) {
      issues.push({ line: record.line, message: "Missing Dari or English; row skipped.", preview: previewOf(record, dariColumn, englishColumn) });
      continue;
    }

    const key = `${dari.toLocaleLowerCase()}::${english.toLocaleLowerCase()}`;
    if (seen.has(key)) {
      duplicates += 1;
      continue;
    }
    seen.add(key);

    const theme = cellAt(record, themeColumn);
    const formLabel = cellAt(record, personColumn);
    const notes = cellAt(record, notesColumn);
    rows.push({
      id: `csv-${record.line}-${rows.length}`,
      dari,
      english,
      category: mapCsvTheme(theme),
      included: true,
      ...(formLabel ? { formLabel } : {}),
      ...(notes ? { notes } : {}),
    });
  }

  if (!rows.length) throw new Error("I couldn’t find any complete Dari–English rows in this CSV.");
  return { rows, issues, duplicates, sourceRows };
}
