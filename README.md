# Dot Dari

A minimal Android app for learning Dari with a personal vocabulary bank. The learner starts with an empty bank and adds their own words; practice games are generated from that saved vocabulary and learner-authored conversation prompts.

## Features

- Eleven practice modes, mixing English-to-Dari, Dari-to-English, Dari-only prompts, and learner-authored question/reply practice.
- Local word bank with Franco Dari, English meanings, categories, editing, search and CSV export.
- Add Dari conversation questions and four possible responses; mark the fitting reply for the “Say something back” game.
- PDF and screenshot import flows with a review step before words are added.
- Local progress tracking and optional device text-to-speech.
- Two-dot visual identity and four-tab navigation.

Vocabulary, conversation prompts and practice progress are stored on the device. The app does not seed vocabulary or dialogue phrases, or send the word bank to the starter backend.

## Development

```sh
pnpm install
pnpm test
pnpm check
```

Android JavaScript bundle validation can be run with Expo. A Pixel 9 APK has **not** been generated in this repository; start an **Android APK (Personal Use)** build from the Manus Dashboard to obtain the installable APK.
