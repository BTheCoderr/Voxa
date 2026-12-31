# What stops Voxa 1.1.0 from being released

Checked 2026-12-31. The code is ready for review. Everything below needs an iPhone, an account, a person who speaks the language, or Baheem's decision.

## Before merging

| # | What | Who |
|---|---|---|
| 1 | **Turn off "Deploy to production" in Supabase** (Project Settings, Integrations, GitHub). While it is on, a merge updates the live server and ends free daily practice for people on today's version, who can't buy Plus | Baheem |
| 2 | Know that merging also publishes the website | Baheem |
| 3 | Review the pull request | Baheem |

## Before the App Store

| # | What | Who |
|---|---|---|
| 4 | Say yes to one build, then do the [iPhone test](VOXA_DEVICE_TEST_PLAN.md). 1.0.1 (8) has none of these changes | Baheem |
| 5 | Make a new Groq key and delete the old one, which was pasted in a chat. Enter it only in Supabase | Baheem |
| 6 | Turn on Groq billing with a spending limit, Google billing for the Gemini backup, and a limit at ElevenLabs | Baheem |
| 7 | A real purchase test with a sandbox account | Baheem |
| 8 | A real iPhone screenshot of the Plus screen for the three plans' review images | Baheem, after the build |
| 9 | Three Apple secrets in Supabase, so deleting an account also disconnects Apple. Steps: [SOCIAL_SIGN_IN.md](docs/SOCIAL_SIGN_IN.md) | Baheem |
| 10 | Google sign-in's audience set to "In production" | Baheem |
| 11a | Add Performance Data and Other Diagnostic Data to the App Store privacy answers. [What to tick](docs/PERFORMANCE_MONITORING.md) | Baheem |
| 11 | A login for Apple's reviewer, typed only into App Store Connect | Baheem |
| 12 | Read 10 to 20 real coach replies with the new instructions. It costs a few cents and needs a yes | Baheem, Claude |
| 13 | A fluent read of the new Spanish and Mandarin lines, which Claude wrote | A fluent person |

## Before French and Arabic open

Built and switched off. Baheem made both a goal of 1.1.0, so either these are done first, or 1.1.0 goes out with them off and they follow. That choice is Baheem's.

| # | What | Who |
|---|---|---|
| 13a | Mark the testers' accounts, so they can see both languages in the same TestFlight build. [How](VOXA_DEVICE_TEST_PLAN.md) | Baheem |
| 14 | Fluent French and Arabic readers go through the review sheets | Baheem finds them |
| 15 | Real coach replies and voice clips from a test server, checked by the same people. It costs a few cents and needs a yes | Baheem, Claude |
| 16 | Section 8 of the iPhone test | Baheem |
| 17 | The production switches, server first | Baheem |

Details: [VOXA_FRENCH_ARABIC_REPORT.md](VOXA_FRENCH_ARABIC_REPORT.md).

## On release day, in this order

1. Apply migration `20261231130000_refund_tts_quota.sql`.
2. Wait until 1.1.0 is **live** in the App Store.
3. Deploy `ai-chat-coach`, `elevenlabs-tts` and `delete-account`, with Baheem's yes.
4. Do one practice and one purchase check on a phone.

Between steps 2 and 3, new situations, translations and coach styles won't work fully, because the old server doesn't know them. Keep that gap short. To go back, redeploy the saved earlier functions.

## Can wait

| What | Until |
|---|---|
| Daily free practice | A week of real bills. See the [cost table](VOXA_RELEASE_AUDIT.md) |
| Dialects, and explanations in Spanish and Chinese | A fluent review of each. [Roadmap](VOXA_MULTILINGUAL_ROADMAP.md), [Canadian French and Egyptian Arabic](VOXA_LANGUAGE_VARIANTS.md) |
| Event dates, images and publishing | 1.1.0 is live. [Event registry](VOXA_EVENT_REGISTRY.md) |
| Event links that also open the website | A decision on the final domain, then a new build |
| Expo Doctor's last two checks | A computer that can reach Expo's servers: run `npx expo-doctor` |
