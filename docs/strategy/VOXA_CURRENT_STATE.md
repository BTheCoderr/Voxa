# What Voxa does today

Checked 2026-12-31 from the code on `claude/project-thread-rye9v7`, plus a read of RevenueCat. This describes the next version, not the one on the App Store.

"Works in code" means built and covered by unit tests or a browser run against a mock server. It does not mean tested on an iPhone. See [RELEASE_READINESS.md](RELEASE_READINESS.md) for what still needs a phone.

## Summary

Voxa is a typed or dictated conversation coach with 9 situations and 3 languages (Business English, Spanish, Mandarin). Replies can be read aloud. The strongest parts are gentle level-aware corrections, a recap without scores, and a clear plan screen. The biggest holes are no live voice, no help in English when a beginner gets lost, and no measured learning result.

| Area | State | Detail |
|---|---|---|
| Expo and React Native | Fully implemented | SDK 58, RN 0.88.2, React 19.3, expo-router |
| Onboarding | Fully implemented | Welcome, language, level, goals, microphone. The level is chosen by the person; there is no placement test |
| Text practice with the coach | Works in code | `app/(app)/text-practice/[scenarioId].tsx`, server function `ai-chat-coach`. A real Groq reply passed a live test on 2026-12-29 |
| Dictation | Partial | Uses the phone keyboard's dictation. Voxa receives text only, so it can treat a dictation mistake as the person's mistake |
| Spoken replies | Works in code | ElevenLabs, with limits per person |
| Live voice conversation | Inaccessible in production | Built on OpenAI Realtime, switched off with `EXPO_PUBLIC_AI_MODE`. Its default model is retired |
| Pronunciation scoring, recordings | Missing | Nothing in the app or store text may claim it |
| Situations | Fully implemented | Job interview, business meeting, networking, small talk, airport, restaurant, customer support, travel, dating. The first coach line is the same every time |
| Own situation | New on this branch | "What are you preparing for?" is sent with that practice only |
| Corrections | Partial | 0 to 2 per reply, with a reason. The recap keeps only one phrase |
| Help in English for beginners | Missing | Correction reasons are in English, but the coach's own Spanish or Mandarin reply has no translation |
| Personalization | Partial | Level, focus and recurring skill tags (`coachMemory`, `correctionMastery`, `adaptiveDifficulty`). It doesn't remember what someone talked about |
| Weekly plan and daily practice | Works in code | `weeklyCoachPlan.ts`, Home card |
| Guided lessons | Works in code | Reading lessons, free, saved to the account |
| Returning users | Works in code | Local-time streaks, opt-in reminders, a dismissible come-back card, and now unfinished practice |
| Progress | Partial | Streak, XP, trends and correction patterns. These count activity and tags, not proven speaking gains |
| Analytics | Partial | PostHog events exist. Renewals and expiries are only in RevenueCat. See [RETENTION_AND_ANALYTICS.md](RETENTION_AND_ANALYTICS.md) |
| Subscriptions | Works in code, untested in the store | See [SUBSCRIPTION_AUDIT.md](SUBSCRIPTION_AUDIT.md) |
| Sign-in | Works in code | Email, Apple and Google. Apple and Google are untested on a phone |
| Database and security | Fully implemented | Row-level security, 12 migrations, server-side limits, account deletion. Apple disconnect on deletion needs three server secrets |
| Website | Built, not published | Real privacy, terms and support pages are on this branch |
| App Store listing | Live, old version | [Listing](https://apps.apple.com/app/voxa-ai-speaking-practice/id6771445659) has no ratings yet |
| Automated tests | Fully implemented | 86 unit tests. No automatic test drives the app on a phone. Mobile CI runs only for pull requests into `main`, so not for PR 46 |

## Broken things found in this audit

| Problem | Effect | State |
|---|---|---|
| A long line, a long coach reply or a long goal went over the server's size limit | That send failed, and every later send in the practice failed too | Fixed on this branch |
| Leaving a practice lost it | People lost their free practice progress to a call or a crash | Fixed on this branch |
| Repeated scheduling could leave duplicate reminders | Extra notifications | Fixed on this branch with fixed notification ids |
| README and architecture document described live voice as the main experience | Misleading to anyone reading the repository | Fixed on this branch |

## Data facts

RevenueCat shows 5 customers in the last 28 days, no trials and no revenue. The plans haven't been submitted to Apple yet, so nobody has been able to buy one. Voxa has no usage data that could support a retention claim.
