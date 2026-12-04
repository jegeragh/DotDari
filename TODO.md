# TODO

- [x] Build the Dot Dari portrait app shell and visual identity. The app should have a beautifully minimalistic design in the spirit of “two dots”; use a custom two-dot mark, generous whitespace, and a clear one-handed tab layout. Use the chosen app name “Dot Dari”.
- [x] Implement a genuinely empty, on-device word bank and first-run prompt. The word bank should be empty to start and should prompt the learner to upload what they know; the learner is a complete beginner and will provide their own first word sheet after installing the app.
- [x] Implement word-bank management. Show every saved word in Franco Dari and English; group words by categories such as numbers, verbs and themes; support manual entry/edit/removal, search/filter, and CSV export. Vocabulary and progress should stay on the phone.
- [x] Implement local PDF and screenshot word-sheet import. Let the learner choose a PDF or screenshot, extract available word suggestions on-device, and review/edit/remove suggestions before anything is added to the bank; provide a text-entry fallback if extraction cannot read a file.
- [x] Implement ten different Dari vocabulary games with varied, fresh puzzles generated from words the learner already knows: Flip Cards, Pair Match, Four Choices, Recall & Type, Hear It, Letter Tiles, Odd One Out, Scene Cue, Memory Grid, and Speed Ladder. Include varied answering, matching, flashcards, typing and listening formats; do not seed outside vocabulary to fill rounds.
- [x] Vary question and answer direction. Practice should alternate English-to-Dari and Dari-to-English, and can include Dari-only prompts, while using Franco Dari as the learner-facing Dari form.
- [x] Add optional synthetic pronunciation for words in the personal bank, preferring an Afghan/Herati-style voice when the phone has one installed; clearly handle unavailable or fallback voices without claiming guaranteed Herati audio.
- [x] Add local progress summaries and per-word practice history without account requirements or transmitting the learner’s word bank.
- [x] Prepare Pixel 9 Android app branding and configuration for a sideloadable APK. The source, validation and canonical checkpoint should be ready for the Dashboard’s “Android APK (Personal Use)” build flow; do not claim an APK exists until the Dashboard build actually completes.
- [ ] Generate and deliver the installable Pixel 9 APK through the Dashboard’s “Android APK (Personal Use)” build flow. The JavaScript bundle was validated, but this environment has not produced an APK; the build must complete before an APK can be linked.
- [ ] Sync a separate copy of the project to the user’s “DotDari” GitHub repository, preserving its existing history and the Manus-managed canonical project source.

## Validation

- `pnpm test`: 32 passed, 1 skipped.
- `pnpm check`: passed.
- Android Expo export with `--no-bytecode`: successful; Metro bundled the Android entry point. Hermes bytecode generation is unavailable in this ARM64 sandbox because the installed Hermes compiler is x86-64.
