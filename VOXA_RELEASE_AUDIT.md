# Voxa 1.1.0 release audit

Checked 2026-12-31 on `release/1.1-consolidation`. Written by Claude for Baheem's review.

**The release candidate is ready for code review. It is not ready for the App Store.** Nobody has used it on an iPhone, the server part isn't deployed, and no real AI model has answered the new requests. What is left is in [VOXA_RELEASE_BLOCKERS.md](VOXA_RELEASE_BLOCKERS.md).

Nothing was built, deployed, published, submitted, merged or bought. No paid AI call was made.

## Where the code came from

| Question | Answer |
|---|---|
| What is on TestFlight as 1.0.1 (8)? | Commit `b823ce3` on `claude/project-thread-rye9v7` |
| What does 1.1.0 start from? | The head of [pull request 46](https://github.com/BTheCoderr/Voxa/pull/46), which already contains 40, 43, 44 and 45 |
| Was anything lost? | Work that isn't in 1.1.0 stays on its own branch. Nothing was deleted |
| Not brought over | From `upgrade/voxa-expo-sdk`: a text or voice choice at the start, automatic retry, haptics. From `feature/voxa-guided-learning-flow`: the longer chat onboarding and profile sync |
| Local copies | One working copy here, no stashes. The iMac's own folder was not checked |

The full list of branches is in [BRANCH_CONSOLIDATION.md](docs/strategy/BRANCH_CONSOLIDATION.md). The ivory, plum and apricot design is unchanged.

## Checks

| Check | Result |
|---|---|
| Unit tests | 204 of 204 pass |
| What reaches PostHog, read in a browser | Nothing private |
| TypeScript and lint | No errors or warnings |
| App settings check | Pass: 1.1.0, iOS build number 11. Every protected iPhone feature in the app’s libraries has its permission text (Apple flagged build 10 for a missing one) |
| Real server code with a made-up AI, voice, database and RevenueCat: today's version, 1.1.0, limits, failures, private logs | Pass |
| 1.1.0 requests against the server code that is live today | Practice and voice work. Breakdowns, French and Arabic are refused, with a clear message |
| Buying and restoring with a made-up store, also offline and between accounts | Pass |
| iPhone build 1.1.0 (9), from commit `6bc02fa` | Compiles and passes its file checks. Not uploaded, and never opened on a phone |
| Known security problems in packages | App: 3 moderate, all in Expo's build tools. Website: the rest needs a new major version of Next.js, and the site is plain files without a Next.js server |
| Server type check (Deno), four functions | Pass |
| Database migrations on two scratch databases | Pass |
| iOS bundle export | Pass. This is the JavaScript only, not a native build |
| Web export and website build | Pass |
| Navigation, new and returning person, every screen | Pass |
| French and Arabic, 19 screens each plus practice | Pass in a browser. [Report](VOXA_FRENCH_ARABIC_REPORT.md) |
| Ten event links, cold and while open, a practice from each, and one event played to its end | Pass in a browser |
| Large text, accessibility rules | Pass in a browser |
| Offline phrases, coach down, all services down | Pass |
| Subscription states (free, trial, active, cancelled, payment problem, expired, store down, buying, restoring) | Pass with a stand-in store in a throwaway copy. Prices came from the store, in euros, to prove none is hardcoded |
| Expo Doctor | 18 of 20. The other two need Expo's servers, which this environment blocks, so they are **not checked** |

Run them again with `npm run release:check`. Before a build, check the production settings with `eas env:exec production "npm run release:check -- --settings"`. It stops on test-only switches, missing keys and private keys inside the app.

## What stability means now

- **Starting up:** purchases, reminders, analytics and diagnostics each start on their own. If one fails, the others and the app carry on. Slow storage no longer holds the first screen for more than 3 seconds.
- **Crash reports:** they carry the kind of error and where in the code, never its message, because messages can quote what someone wrote.
- **Analytics:** never receives practice text, situations, transcripts or emails. A test reads every analytics call and fails if one passes them.
- **Dictation:** turned into text on the phone itself. Voxa never receives a recording.
- **Failures aren't charged:** a coach reply is counted only after it arrives. A failed voice play is given back, once migration `20261231130000` is applied.

## What a practice costs

Estimates from the size of our real instructions, not from a bill.

| Prices used | |
|---|---|
| Groq gpt-oss-20b (answers first) | $0.17 in, $0.36 out per million tokens, [as of 1 December 2026](https://pricingsaas.com/news/article/groq-raised-gpt-oss-120b-and-20b-token-prices). It roughly doubled that day for input |
| Groq gpt-oss-120b (backup, and first for Arabic) | $0.33 in, $0.71 out, same source |
| ElevenLabs Flash voice | [$0.04 per 1,000 characters](https://elevenlabs.io/pricing/api) |

| | Coach text | Voice | Total |
|---|---|---|---|
| Typical 12-reply practice, every reply played (about 120 characters each) | $0.005 | $0.05 | **about $0.06** |
| The same with the larger model | $0.009 | $0.05 | about $0.06 |
| One free practice at its limits | up to $0.02 | $0.16 | **up to $0.18** |
| A Plus member at every limit, every day, 30 days | $1 to $3 | $12 | **up to $15 a month** |

- Assumes 1,300 tokens in and 400 out per reply. Check against the first real Groq and ElevenLabs bills.
- **Voice is about nine tenths of the cost.** The phone's own voice is the fallback and costs nothing.
- A Plus member who uses everything daily costs more than $7.99 brings in. That should be rare, but watch it. Lowering 10,000 voice characters a day is the setting that matters.

### The daily free practice

It is built on the server and in the app, and **off**. With 1,000 people using it fully every day, it would cost about $60 a day in typical use and up to $180. The single free practice costs that once per person.

To turn it on later: set `FREE_DAILY_PRACTICE_ENABLED=true` in Supabase. `FREE_DAILY_MESSAGE_LIMIT` (12), `FREE_DAILY_PRACTICE_LIMIT` (1) and the `FREE_TTS_*` limits set its size. The server enforces it. The app reads the switch from the server, so it needs no new build. Recommendation: keep it off until a week of real bills, then start with a lower voice limit.
