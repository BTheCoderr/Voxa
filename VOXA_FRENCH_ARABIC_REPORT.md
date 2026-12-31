# French and Arabic in Voxa 1.1.0: implementation report

2026-12-31, on `release/1.1-consolidation`, [pull request 47](https://github.com/BTheCoderr/Voxa/pull/47).

**The engineering is complete. Neither language is ready for the public.** Claude wrote all the French and Arabic, no fluent person has read it, no real AI model has answered in it here, and nobody has used it on an iPhone. Both stay off in production.

## What was built

| Asked for | Built |
|---|---|
| French (France) and Modern Standard Arabic | Every scenario, lesson, onboarding step, correction, recap, suggestion and progress screen |
| Real curriculum | 15 lessons per language: 5 beginner, 5 intermediate, 5 advanced, each different |
| Tu and vous | The scene picks one, the person can change it, and the coach is told to keep to it. The server notes which one each reply used, but doesn't block a slip |
| Arabic writing | Right-to-left layout, mixed text, punctuation, numbers, optional vowel marks, Latin-letter reading |
| Learning English with help in French or Arabic | Corrections, tips and lesson texts in the person's language |
| App interface | About 1,400 texts in each language, plus permission questions and reminders. This is a separate setting from the language being learned |
| Speech | The app asks the iPhone which languages it can hear, tries another region of the same language, and otherwise says so and keeps typing open |
| Separate progress | Progress, corrections, missions, unfinished practice, plans, event steps and saved phrases are kept per language |
| Wrong-language replies | The server notices clear cases and lets the next model answer instead |
| Test environments | On in the `development` and `language-review` build profiles and with `npm run start:languages`. A check fails if production switches one on |
| Review material | 24 example exchanges in each language and 8 each for English learners, across the three levels. `npm run review:languages -- <folder>` makes the reviewer's sheets |
| App Store drafts | [French and Arabic](docs/APP_STORE_FRENCH_ARABIC.md) |
| Canadian French and Egyptian Arabic | [Evaluated](VOXA_LANGUAGE_VARIANTS.md): keep both off for now |
| Research audit | [Every finding and its state](docs/strategy/RESEARCH_AUDIT.md) |

The 64 example exchanges are written samples of good coaching. They aren't replies from the live coach.

## Files

177 files since the scope changed: 42 new and 135 changed. [The full list](https://github.com/BTheCoderr/Voxa/compare/c02b627...release/1.1-consolidation).

- **New texts:** `lib/i18n/` (French and Arabic catalogs), `constants/frenchArabicLessons.ts`, `locales/`
- **Coach:** `supabase/functions/ai-chat-coach/`, `supabase/functions/_shared/`
- **Screens:** nearly every file in `app/`, `components/practice/`, `components/progress/` and `components/ui/`
- **Text direction and speech:** `lib/text/direction.ts`, `lib/speech/`
- **Separate progress:** `lib/practice/`, `lib/prepare/`, `lib/events/`, `lib/progress/`
- **Test material:** `evaluation/`, `tests/`, `scripts/smoke-languages.mjs`, `scripts/web-stand-in.mjs`
- **Website:** `marketing/app/interview-practice/`, `marketing/app/switching-apps/`

## Checks

| Check | Result |
|---|---|
| Unit tests | All pass |
| Every Arabic line against its Latin-letter reading: 60 lesson lines, 24 examples and the coach's first lines | Each reading fits its own line |
| Spelling, about 1,750 French and 1,820 Arabic texts against dictionaries | No misspelling found. This doesn't judge grammar or style |
| TypeScript, lint, app settings, server type check | Pass |
| French and Arabic in a browser: 19 screens each, onboarding, lessons, practice, switching languages | Pass, 73 captures looked over |
| Normal app in a browser: 30 screens, 10 event links, large text, no server, a server that never answers | Pass |
| iPhone JavaScript bundle and website build | Pass. This isn't an iPhone build |

The browser checks use a stand-in server with prepared replies. They prove that the screens work, not that the coach's French or Arabic is good.

### Problems found and fixed on the way

- Repeated Arabic mistakes were never counted, so nobody would have seen them.
- Mixed Arabic and French lines ran in the wrong direction, and a French “?” could land alone on a line.
- A mission from the previous language could stay on Home after switching.
- Home waited for the server, so a dead connection showed only a loading screen.

## What still blocks opening French or Arabic

| # | Blocker | Who |
|---|---|---|
| 1 | A fluent French reader and a fluent Arabic reader go through the sheets, starting with the first three tabs | Baheem finds them |
| 2 | Their corrections go into the app | Claude |
| 3 | Real coach replies from a **test** server with both languages on, read by the same people. It costs a few cents and needs a yes | Baheem, Claude |
| 4 | Listening to real voice clips in both languages | The readers |
| 5 | One iPhone build with the `language-review` profile, then [section 8 of the phone test](VOXA_DEVICE_TEST_PLAN.md): Arabic layout, keyboard, dictation and sound | Baheem |
| 6 | The production switches, server first and app second | Baheem |

What stops 1.1.0 itself is in [VOXA_RELEASE_BLOCKERS.md](VOXA_RELEASE_BLOCKERS.md).

## Known limits

- The privacy, terms and support pages are in English only. The app says so in French and Arabic.
- Intermediate and advanced lessons for Spanish, Mandarin and Business English still reuse the beginner ones.
- In a browser the Arabic back arrow points left. iPhones should turn their own; it is in the phone test.
- The server catches clear wrong-language and wrong-dialect replies, not subtle ones.
