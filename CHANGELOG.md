# Changelog

## Current production line

Voxa is publicly available on the Apple App Store as **Voxa AI Speaking Practice**.

The repository mobile configuration is currently version **1.0.0**. The product includes realistic text practice, voice playback, Business English / Spanish / Mandarin paths, structured corrections, XP/streak progress, history, and the AI-provider architecture documented in this repo.

## 1.0.1 — unreleased (prepared 2026-11-26)

Realtime voice remains disabled.

- Library: a Learn section with 24 teaching guides for Business English, Spanish and Mandarin. Each explains one idea, shows common mistakes, checks understanding, asks for the lines from memory and leads into a conversation. Needs a fluent read before release.
- Redesign: plum, ivory, lavender and apricot across every screen, with the folded V icon and a plum launch screen.
- Navigation: Home now leads with today’s practice; scenarios move to a new Library tab and difficulty lives in Profile.
- Practice: corrections show what you said, a better version with only the change marked, the reason, and replay. The recap leads with one phrase to keep.
- Progress: sessions, minutes and practiced days for the week, plus recent practice.
- Profile: language, level and reminders are now simple rows; Library filters by Work, Travel and Social.
- Voxa Plus: each account gets one free practice with the coach. A weekly, monthly or yearly plan lets people keep practicing. Lessons and history stay free.
- Sign in with Apple and Google, beside email. Each button appears once its provider is switched on in Supabase.
- Dark mode on iPhone and iPad, following the system setting.
- iOS no longer declares background audio. Voxa plays and records only while it is open.
- Guided lessons: the lesson map, lessons and opening questions from the `feature/voxa-guided-learning-flow` build are carried forward, and completed lessons are kept.

- Account deletion: `delete-account` Edge Function source committed and tested; deleting an account also clears on-device practice data. Privacy screen documents in-app deletion.
- Usage limits: quota tables are now in migrations; the coach message count is atomic and the daily session limit counts sessions started; per-user daily cap on voice playback (TTS).
- Security: voice playback (TTS) requires a signed-in user; Diagnostics hidden in App Store builds.
- Live voice is no longer mentioned in setup, the Library or the AI permission screen while it is off.
- Website: full privacy policy, terms and support pages, and a home page with the logo, typeface and waveform of the current brand.
- Copy: removed beta/developer-facing text from auth errors and the crash screen.
- Engineering: unit tests (`npm test`), SQL migration tests, CI checks every Edge Function; Dependabot no longer proposes Expo-SDK-incompatible upgrades.

## Earlier work

Pre-App-Store TestFlight and beta milestones remain documented under `docs/`. Those files are historical release evidence, not the current product-status source of truth.

## Policy

Add a dated release entry whenever the App Store marketing version changes.
