# Dot Dari — implementation and design plan

## Product scope

Dot Dari is a complete-beginner Dari vocabulary practice app for Android, designed for an installable Pixel 9 APK. The learner begins with an empty bank, adds words manually or imports their own PDF/screenshot word sheet, reviews extracted suggestions before saving, and practices only with words in that personal bank. When the learner explicitly requests AI help, pasted or extracted Persian-script words and English verb forms may be sent to the app's server-side language service for Dari/English translation and conjugation; reviewed results and all ongoing vocabulary/progress remain on-device, and CSV export provides a portable backup. The managed backend/database are not used to store personal vocabulary or progress.

## Design

- **Design Movement:** Quiet editorial minimalism with the restraint of a small, tactile language-learning object; the user's “two dots” direction anchors the brand.
- **Core Principles:** One clear action at a time; whitespace is functional; own-vocabulary-first learning; feedback is warm and brief.
- **Color Philosophy:** Warm paper and ink form the calm base, with a deep botanical green as the ownable action color and a small soft-lime note for the paired-dot mark. Color indicates state, never decoration for its own sake.
- **Palette:** Paper `#F7F7F2`, white `#FFFFFF`, ink `#20231F`, muted ink `#72766F`, line `#E7E8E0`, botanical `#355A48`, pale mint `#E6F0E8`, and dot-lime `#D9EA77`.
- **Layout Paradigm:** Portrait-first, one-handed flow with an editorial home screen, compact bottom navigation, vertically composed lesson cards and grouped word lists; avoid dashboard grids and dense controls.
- **Signature Elements:** Two unequal paired dots beside the wordmark; hairline dividers with generous margins; a single large prompt paired with a calm answer surface.
- **Interaction Philosophy:** Taps advance focused tasks, inline forms keep adding/editing quick, imported OCR results are always reviewed before saving, and no vocabulary is silently invented or added.
- **Animation:** Short, subtle spring transitions for card flips and tab changes; a restrained two-dot pulse for success; haptics only on meaningful answer/selection; no confetti or persistent motion.
- **Typography System:** Georgia for large reflective prompts and system sans-serif for compact labels, controls and transliterations; use clear type scale, tabular numeric counts, and high-contrast ink.
- **Brand Essence:** A private, gentle practice companion that turns a learner’s own Dari word sheet into fresh micro-lessons. Personality: calm, personal, encouraging.
- **Brand Voice:** Short, specific and never scolding. Examples: “Start with words you already know.” / “Your words. A new way to remember them.”
- **Wordmark & Logo:** “Dot Dari” as a clean, low-weight wordmark paired with a custom two-dot square launcher icon, without text embedded in the icon.
- **Signature Brand Color:** Botanical `#355A48`.

## Implementation approach

- Preserve the fixed Expo Router / React Native / TypeScript starter. Use portrait native screens and the existing NativeWind conventions where useful.
- Replace the sample home screen with four compact tabs: Today, Play, Words, and Progress. Keep the home empty state explicit and route both import and manual-add actions to the bank flow.
- Model a vocabulary item as a local record with stable ID, Franco Dari, English meaning, category, optional Persian-script spelling and verb-conjugation group/person metadata, timestamps, and review metadata. Start with zero vocabulary records; provide categories such as Numbers, Verbs, Greetings, Family, Food, Travel, and Themes without pre-populating words.
- Store vocabulary, per-word practice stats, streak/session summaries, and settings in AsyncStorage through a typed repository/context. Do not send these personal records to the managed API/database.
- Implement manual add/edit/delete and search/category grouping. CSV export includes Franco Dari, English, category, and relevant timestamps, with native sharing/download behavior.
- Implement PDF and screenshot import using native file/photo selection and on-device extraction where supported. Parse extracted lines into candidate word/meaning/category rows, allow editing/removal, and only add after an explicit review confirmation. Keep an accessible text-entry fallback when a scanned file has no readable text. Add an opt-in translation/conjugation action for Persian-script words and English/Dari verb forms; clearly disclose that only the submitted text is sent to the server-side AI service, return Franco Dari plus Persian script and English meanings, and generate a six-person present-tense indicative set for a supplied verb form. Review/edit all rows before saving locally, keep conjugated forms linked, and include Persian and conjugation fields in CSV export.
- Add a separate local CSV path for the learner's `Theme`, `Persian_Franco`, `English`, `Verb_Person`, and `Notes` columns. Parse quoted RFC-style CSV, map themes to existing shelves, report skipped/duplicate rows, review compactly, and preserve notes in local storage, word editing/search/display, and CSV export. Offer a disclosed, explicitly tapped, bounded AI check that sends only Dari/English pairs and labels outcomes as match/uncertain/mismatch without claiming certainty.
- Provide the original ten play modes—Flip Cards, Pair Match, Four Choices, Recall & Type, Hear It, Letter Tiles, Odd One Out, Scene Cue, Memory Grid, and Speed Ladder—plus “Say something back”: show a question in Franco Dari and four possible Dari replies, and let the learner choose the one that makes sense. The learner authors and stores these dialogue prompts locally; do not seed the bank or dialogue game with unprovided phrases. Generate vocabulary rounds only from saved words, shuffle prompts/options, and disable/guide modes when there is insufficient learner material.
- Use optional on-device OS speech through Expo speech APIs with an Afghan Dari/Herati-style locale preference when a compatible voice is installed. Speech remains opt-in and uses words already on-device; expose a fallback/unavailable state rather than claiming that every Android TTS engine provides a Herati voice.
- Replace the starter's generic icon/splash/adaptive-icon artwork with an original two-dot mark; preserve the generated app identifiers and fixed 8081/3000 development setup.
- Use TypeScript types around local storage, game/question generation and import parsing; put reusable domain logic in `lib/dari/` and focused unit checks under `tests/`.
- Target the native Android Personal Use APK flow in the Webdev Dashboard after implementation is checkpointed. The sandbox does not run native release builds; do not describe the source project or Expo preview as an APK.

## Project structure

- `app/(tabs)/_layout.tsx`: branded tab navigation.
- `app/(tabs)/index.tsx`: Today/home and empty-bank onboarding.
- `app/(tabs)/practice.tsx`: game catalogue and active session surfaces.
- `app/(tabs)/words.tsx`: searchable, grouped bank; add/edit and import/review flows; CSV export.
- `app/(tabs)/progress.tsx`: local-only streak, sessions and recall summary.
- `components/dari/`: reusable buttons, two-dot mark, word row, game card, prompt/answer and modal/form pieces.
- `lib/dari/types.ts`: local records and game definitions.
- `lib/dari/storage.tsx`: AsyncStorage repository/provider and hooks.
- `lib/dari/games.ts`: fresh vocabulary-derived round generation and mode logic.
- `lib/dari/import.ts` and `lib/dari/csv-import.ts`: local PDF/screenshot text extraction, line parsing, bounded CSV selection/parsing, category mapping and candidate review preparation; server-assisted word enrichment and pair checks are called through the typed API client only after user action.
- `server/routers.ts`, `server/dari/enrichment.ts` and `server/dari/verification.ts`: validate bounded translation/conjugation and pair-check requests, call the server-side AI helper, validate complete responses, and do not store submitted or returned text.
- `lib/dari/export.ts`: CSV escaping, generation and sharing/download.
- `tests/`: unit coverage for round generation, CSV quoting and import parsing.
- `assets/images/`: app icon, adaptive icon layers, splash and favicon using the same mark.
