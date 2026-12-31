# Canadian French and Egyptian Arabic

Evaluated 2026-12-31. **Recommendation: keep both off in 1.1.0.** Do Canadian French first, once French (France) has passed its fluent review. Offer Egyptian Arabic later as typed practice only, and don't promise dictation or an Egyptian voice.

| | French (Canada) | Egyptian Arabic |
|---|---|---|
| Coach instructions and switch | Built, off | Built, off |
| Written coach replies | Likely close to French (France), with different words. Not tested | Riskier. A study of large language models found they [produce dialects less well than they understand them](https://arxiv.org/abs/2412.04193v2), because they lean away from writing dialect. Voxa's own model wasn't tested |
| Mix-up check | None that tells it from French (France) | Catches clear words from another dialect. Can't prove a reply is Egyptian |
| Dictation on iPhone | `fr-CA` is in a [published list of Apple's speech languages](https://www.mbsplugins.eu/SpeechRecognitionSupportedLocales.shtml) | The same list has **only `ar-SA`** for Arabic. Voxa would fall back to it, so Egyptian words may be written wrongly |
| Voice | ElevenLabs [names French (Canada)](https://elevenlabs.io/docs/models) | ElevenLabs names Saudi Arabia and the UAE only. **No Egyptian voice to promise** |
| App interface | French works. A few words differ (courriel, fin de semaine) | Modern Standard Arabic is what people expect to read |
| Lessons and opening lines | France's. About 15 lessons and 32 opening lines need a Québec read, mostly for meals, shopping and how soon people say “tu” | Modern Standard Arabic's can't be reused. About 15 lessons and 21 openings need writing from new |
| App Store listing | Its own [French (Canada) listing](https://developer.apple.com/help/app-store-connect/reference/app-information/app-store-localizations/) | Shares the one Arabic listing |
| Who must check it | Someone from Québec | Someone who grew up in Egypt |

The Apple list comes from another company's page, not from Apple. The iPhone's own list is the final word: the app asks it before every dictation.

## What would change the recommendation

- **French (Canada):** French (France) passes, a person from Québec passes 20 replies, and people ask for it.
- **Egyptian Arabic:** Modern Standard Arabic passes, 20 real coach replies stay Egyptian by an Egyptian reader's judgement, and the app says that dictation expects standard Arabic.

Don't call either one available until then. Real replies cost a small amount and need Baheem's yes.
