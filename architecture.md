# Dot Dari architecture

## Product shape

Dot Dari is a portrait-first Expo Router app for beginner Dari practice. It uses a quiet editorial-minimal design, one-handed navigation, and vocabulary supplied by the learner. The bank starts empty; it is not seeded with sample vocabulary.

## Runtime and storage

- The client uses React Native, TypeScript, Expo Router, NativeWind and AsyncStorage.
- Express and tRPC provide the existing server-side translation/conjugation service and an optional bounded Dari–English pair-check route.
- Word records, notes, conversation prompts and practice progress stay in AsyncStorage on the phone. The server must not persist submitted vocabulary or results.
- CSV export is a local file/share operation. PDF/screenshot extraction stays on-device where supported.

## Import flow

- Keep the focused two-step importer: choose or enter a source, then edit/review rows before explicit save.
- Paste/PDF/screenshot input uses the existing extraction and simple-pair parsing paths.
- CSV uses its own RFC-style parser. Its `Theme`, `Persian_Franco`, `English`, `Verb_Person`, and `Notes` fields map to category, Franco Dari, English, form label and optional note.
- CSV selection parses locally, reports ignored rows/duplicates, and shows a compact review. Translation checking is opt-in and sends only Dari/English pairs after an explicit tap.

## Visual and interaction system

- Use warm paper and white surfaces, dark ink, muted labels and botanical green actions.
- Preserve the paired-dot identity, generous spacing, thin dividers, and focused screens.
- Keep import review calm and brief. Show AI outcomes as match, review or mismatch; never imply certainty.

## Main project areas

- `app/(tabs)/`: Today, Play, Words and Progress screens.
- `components/dari/`: reusable UI, word editor and importer.
- `lib/dari/`: local types, storage, games, import parsing, and CSV export.
- `server/dari/`: bounded AI enrichment and pair-check logic.
- `tests/`: parser, export, enrichment and app-domain tests.
