# Voxa multilingual roadmap

Each step opens one language after a person who speaks it has checked it. No dates, because they depend on finding those people. What each language can do now: [VOXA_LANGUAGE_MATRIX.md](VOXA_LANGUAGE_MATRIX.md).

| Order | What | Ready to open when |
|---|---|---|
| 1 | Check Spanish and Mandarin, which people already use | A fluent person passes the seven checks |
| 2 | French (France) | The same, plus formal and informal "you" |
| 3 | French (Canada) | A person from Québec passes it. Don't reuse the France check |
| 4 | Modern Standard Arabic | The same, plus right-to-left on an iPhone and vowel marks |
| 5 | Explanations in Spanish, then French, Arabic, Chinese and Portuguese | A person who speaks it reads 20 explanations |
| 6 | One spoken Arabic dialect, Egyptian first | A person from there passes it. Text first, voice only if it sounds right |
| 7 | Levantine, Gulf, Darija | One at a time, each with its own reviewer |
| 8 | Portuguese, Japanese, Korean | Enough people ask. See the notes below |
| 9 | Haitian Creole, Cape Verdean Creole | A voice exists, or people want text only |

French (France) and Modern Standard Arabic are built for 1.1.0 and wait for their review: [report](VOXA_FRENCH_ARABIC_REPORT.md).

Egyptian comes first as a guess about demand. Ask people before starting.

## Turning one on

Both sides need it. Start with the server, so the app never offers something the server refuses.

| | Supabase setting | App setting, needs a new build |
|---|---|---|
| French | `FRENCH_ENABLED=true` | `EXPO_PUBLIC_FRENCH_ENABLED=true` |
| French (Canada) | `FRENCH_DIALECTS=canada` | `EXPO_PUBLIC_FRENCH_DIALECTS=canada` |
| Arabic | `ARABIC_ENABLED=true` | `EXPO_PUBLIC_ARABIC_ENABLED=true` |
| Arabic dialects | `ARABIC_DIALECTS=egyptian` | `EXPO_PUBLIC_ARABIC_DIALECTS=egyptian` |
| Explanations | `COACHING_LANGUAGES=es,fr` | `EXPO_PUBLIC_COACHING_LANGUAGES=es,fr` |
| App interface | None | `EXPO_PUBLIC_INTERFACE_LANGUAGES=fr,ar` |

To turn one off quickly, change the Supabase setting. The server then refuses that language, and saved progress stays. Remove it from the app in the next build.

Until a language passes, keep it out of the App Store text, the website and screenshots.

## Adding a new language

1. Add it to `supabase/functions/_shared/languages.ts` with a switch and `evidence` set to unverified.
2. Add opening lines in `lib/practice/scenarioStarter.ts` and lessons in `constants/lessonPaths.ts`.
3. Run the tests. They fail if something is missing.
4. Have it checked, then open it.

| Language | Decide or solve first |
|---|---|
| Portuguese | Brazil or Portugal |
| Japanese | Reading help above characters, and politeness levels |
| Korean | Politeness levels |
| Haitian Creole | No listed voice. Text only at first |
| Cape Verdean Creole | No listed voice, and spelling differs by island. Choose one with a native speaker |
