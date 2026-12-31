# Voxa language matrix

Checked 2026-12-31. The table comes from `supabase/functions/_shared/languages.ts`, the one list that the app and the server share.

- **Verified:** seen working with real output, or real automated tests.
- **Built, unverified:** the code is there, but nobody has checked real output.
- **Unsupported:** Voxa doesn't do this, and doesn't say it does.
- **Planned:** only a name on a list.

| | Business English | Spanish | Mandarin | French | Arabic | Portuguese | Japanese | Korean | Haitian Creole | Cape Verdean Creole |
|---|---|---|---|---|---|---|---|---|---|---|
| Shown in the app | Yes | Yes | Yes | No, switched off | No, switched off | No | No | No | No | No |
| Text practice | Verified | Built, unverified | Built, unverified | Built, unverified | Built, unverified | Planned | Planned | Planned | Planned | Planned |
| Speech to text | Built, unverified | Built, unverified | Built, unverified | Built, unverified | Built, unverified | Planned | Planned | Planned | Planned | Planned |
| Voice playback | Verified | Built, unverified | Built, unverified | Built, unverified | Built, unverified | Planned | Planned | Planned | Planned | Planned |
| Translation | Built, unverified | Built, unverified | Built, unverified | Built, unverified | Built, unverified | Planned | Planned | Planned | Planned | Planned |
| Grammar corrections | Built, unverified | Built, unverified | Built, unverified | Built, unverified | Built, unverified | Planned | Planned | Planned | Planned | Planned |
| Dialect accuracy | Unsupported | Unsupported | Unsupported | Built, unverified | Built, unverified | Planned | Planned | Planned | Planned | Planned |
| Explained in your own language | Built, unverified | Built, unverified | Built, unverified | Built, unverified | Built, unverified | Planned | Planned | Planned | Planned | Planned |
| Right to left | Not needed | Not needed | Not needed | Not needed | Built, unverified | Planned | Planned | Planned | Planned | Planned |
| Automated tests | Verified | Verified | Verified | Verified | Verified | Planned | Planned | Planned | Planned | Planned |

"Verified" for Business English rests on one real coach reply and one real voice clip on 29 December 2026. Automated tests prove that the right instructions, switches and layout are used. They can't prove that the language is right.

Spanish and Mandarin practice was already in the App Store version. It is "unverified" because nobody has recorded a check of real replies. The Spanish region and the Mandarin variety aren't promised.

## Dialects

All of them are **off** and **unverified**. Each needs its own switch as well as the language's.

| Dialect | Written coach replies | Dictation asks the iPhone for | Voice |
|---|---|---|---|
| French (France) | Built | `fr-FR` | ElevenLabs lists it |
| French (Canada) | Built | `fr-CA` | ElevenLabs lists it |
| Modern Standard Arabic | Built | `ar-SA` | No separate listing. ElevenLabs names Saudi Arabia and the UAE |
| Egyptian | Built | `ar-EG`, probably falling back to `ar-SA` | **Not listed** |
| Levantine | Built | `ar-LB` | **Not listed** |
| Gulf | Built | `ar-AE` | Closest listing is the UAE |
| Moroccan Darija | Built | `ar-MA` | **Not listed** |

- Voice source: [ElevenLabs models](https://elevenlabs.io/docs/models). The model reads Arabic text without promising an accent, so **don't call a voice Egyptian, Levantine or Moroccan**.
- Dictation works only on the phone itself, so it depends on what each iPhone has downloaded. When a language isn't there, Voxa says so and typing still works.
- If a reply uses clear words from another Arabic dialect, the server notices and doesn't label it as the chosen one. That catches obvious mix-ups only.
- French and Arabic each have 15 guided lessons, five at each level, written by Claude and not yet read by a fluent person. The Arabic ones are Modern Standard Arabic, and the app says so.
- The app interface is also in French and Arabic, as a separate setting, and off in production.
- Why Canadian French and Egyptian Arabic stay off: [VOXA_LANGUAGE_VARIANTS.md](VOXA_LANGUAGE_VARIANTS.md).

## The AI model

Published scores on a general knowledge test in each language, [reasoning set to low](https://arxiv.org/html/2508.10925v1). They hint at language ability. They aren't a measure of teaching or dialects.

| | Arabic | French | Spanish | Chinese | Portuguese | Japanese | Korean |
|---|---|---|---|---|---|---|---|
| gpt-oss-120b | 75.0 | 79.6 | 80.6 | 77.9 | 80.0 | 77.0 | 75.2 |
| gpt-oss-20b, Voxa's first choice | 65.6 | 73.2 | 75.0 | 72.1 | 73.3 | 70.4 | 69.8 |

Arabic is clearly weaker on the smaller model, so Arabic uses the larger one first.

## What a fluent person still has to check

For each language and dialect, before its switch goes on:

1. Read the built-in opening lines, suggested replies, lessons and app texts. Claude wrote them. `npm run review:languages -- <folder>` makes the sheets.
2. Read 20 real coach replies across beginner and advanced, formal and casual.
3. Check 20 corrections: is each one right, and is the original really wrong?
4. Check 10 translations, and pinyin, Latin spelling or vowel marks where used.
5. Listen to 10 voice clips and say what accent they hear.
6. Dictate 10 sentences on an iPhone.
7. For a dialect: say whether it is really that dialect. One reply in another dialect is a fail.

Record who checked and when, then change `evidence` in the shared list. Real replies cost a small amount and need Baheem's OK first.
