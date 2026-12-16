# Dot Dari product requirements

## Product and learning experience

- Dot Dari is a minimal, beginner-friendly Dari vocabulary practice app for Android, with the learner's own words as the source for lessons and games.
- Start with an empty vocabulary bank. Keep vocabulary, conversation prompts, and practice progress on the phone. Do not send or store them remotely by default.
- Support manual word entry, search, category shelves, CSV export, locally read PDF/screenshot imports, and an editable review step before saving extracted words.
- Keep the eleven vocabulary game modes and the learner-authored four-option Dari conversation-response game. Generate practice only from the learner's saved words and prompts.
- Offer optional device speech and clearly identify unavailable or fallback speech voices.
- Prepare project source for the Dashboard Android APK (Personal Use) flow. Do not claim an APK exists until that build succeeds.

## Vocabulary import

- Preserve the existing short two-step import design: add or choose source, then review before saving. Do not restore a cluttered all-in-one importer.
- Add a direct CSV picker for files with `Theme`, `Persian_Franco`, `English`, `Verb_Person`, and `Notes` columns. Map those to category, Franco Dari, English meaning, form label, and an optional note.
- Parse CSV separately from pasted lines. Support UTF-8 BOM, CRLF, quoted commas, escaped quotes, and quoted newlines. Accept common equivalent header names, report skipped malformed rows and duplicates, and enforce size and row limits.
- Map supplied themes to the closest existing shelf: Numbers, Verbs, Greetings, Family, Food, Travel, Everyday, or Themes. Keep unrecognized themes in Themes.
- After selecting a CSV, show the recognized word count and a compact review. The learner can edit/remove rows and import with one explicit action.
- Notes are optional, remain local, can be edited, searched and displayed in the word bank, and are included in CSV export.

## Optional translation check

- Let the learner explicitly request an AI check of the Dari–English pairs after importing a CSV. Never invoke the check automatically.
- Before the action, disclose that only the Dari/English pairs are sent for checking; do not send the complete file, notes, or unrelated local vocabulary.
- Return per-pair statuses: match, uncertain, or mismatch. Offer a suggested English meaning when a clear mismatch has a plausible correction.
- Show progress and results in the review screen. Keep checking optional and allow the learner to edit, remove, or save reviewed rows.
- Describe results as likely concerns rather than a guarantee of correctness. Do not persist submitted pairs on the server.
- Bound and validate batches on the server, and reject incomplete or malformed model responses rather than treating them as verified.
