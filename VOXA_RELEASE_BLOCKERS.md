# What stops Voxa 1.1.0 from being released

Checked 2026-12-31. The code is ready for review. Everything below needs an iPhone, an account, a person who speaks the language, or Baheem's decision.

## Before merging

| # | What | Who |
|---|---|---|
| 1 | **Turn off "Deploy to production" in Supabase** (Project Settings, Integrations, GitHub). While it is on, a merge updates the live server by itself. People on today's version keep their daily limits now, but a server update should happen when you choose | Baheem |
| 2 | Know that merging also publishes the website | Baheem |
| 3 | Review the pull request | Baheem |
| 3a | On the red GitGuardian check, press **Skip: false positive**. Both findings are made-up test tokens in old commits, and the files no longer hold them. The check reads every commit in the pull request, so new code can't turn it green | Baheem |

## Before the App Store

| # | What | Who |
|---|---|---|
| 4 | Say yes to build 11, then do the [iPhone test](VOXA_DEVICE_TEST_PLAN.md). Apple flagged 1.1.0 (10) for a missing photo permission text, which is fixed. Run `npm run check:app -- Voxa.ipa` on the finished build before it is uploaded | Baheem |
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

## The server update, before Apple's review

The new server now works for both versions, so it no longer has to wait for 1.1.0 to be live. Update it **before** the review: until then, a phone with 1.1.0 can't show a breakdown, and Plus doesn't raise the limits, so Apple's reviewer would see features that don't work.

1. Save the live functions, so they can be put back.
2. Apply migration `20261231130000_refund_tts_quota.sql`. It only adds a function.
3. Deploy `ai-chat-coach`, `elevenlabs-tts` and `delete-account`, with Baheem's yes.
4. Do one practice with today's App Store version and one with 1.1.0.
5. Do the steps marked **S** in the iPhone test.

To go back, redeploy the saved functions. The migration can stay.

**How the server tells the versions apart.** 1.1.0 sends `plusReady` with each request. A request without it gets what today's version has: 20 replies, 5 practices and 60 voice plays a day, and messages that don't mention Plus. A person who knows how to write such requests by hand could get those limits too, which is no more than everyone has today. When hardly anyone uses an older version, set `OLD_APPS_DAILY_LIMITS=false` in Supabase.

## Updates over the air

Every 1.1.0 install checks the production channel when it opens. An update published there reaches all of them, App Store users included. Publish only with Baheem's yes, and with `--environment production`, so test settings can't slip in.

## Can wait

| What | Until |
|---|---|
| Daily free practice | A week of real bills. See the [cost table](VOXA_RELEASE_AUDIT.md) |
| Dialects, and explanations in Spanish and Chinese | A fluent review of each. [Roadmap](VOXA_MULTILINGUAL_ROADMAP.md), [Canadian French and Egyptian Arabic](VOXA_LANGUAGE_VARIANTS.md) |
| Event dates, images and publishing | 1.1.0 is live. [Event registry](VOXA_EVENT_REGISTRY.md) |
| Event links that also open the website | A decision on the final domain, then a new build |
| Expo Doctor's last two checks | A computer that can reach Expo's servers: run `npx expo-doctor` |
