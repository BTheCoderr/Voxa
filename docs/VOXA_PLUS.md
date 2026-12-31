# Voxa Plus

A subscription to keep practicing with the AI coach. Each account gets one free practice, for good. Guided lessons (reading, and marking one complete) and history stay free.

| | Free, once | Plus, per UTC day |
|---|---|---|
| Coach replies (the last one is kept for the recap) | 12 | 60 |
| Practices | 1 finished | 20 started |
| Voice plays | 15 | 40 |
| Voice characters | 4,000 | 10,000 |

- The free practice is used up by a recap after three or more lines, or by 12 replies. Someone who leaves early can use what is left.
- Free use is counted on one row per account, dated 1970-01-01, in `ai_coach_usage` and `tts_usage`. Earlier practice isn't counted, so people who already use Voxa get one free practice too.
- Defaults live in `ai-chat-coach/limits.ts` and `elevenlabs-tts/quota.ts`; server settings named in each `index.ts` override them. The app shows its own copy from `lib/purchases/plans.ts`, and a test fails if the defaults differ.
- `AI_DAILY_*`, `GUEST_*` and the plain `TTS_DAILY_*` server settings no longer do anything.

## Option: a daily free practice (off)

`FREE_DAILY_PRACTICE_ENABLED=true` on the server replaces the one free practice with an allowance that starts again each UTC day, voice plays included. `FREE_DAILY_MESSAGE_LIMIT`, `FREE_DAILY_PRACTICE_LIMIT` and `FREE_TTS_*` set its size. The app reads which one is on from the server, so its wording follows without a new build. Costs and advice: [VOXA_RELEASE_AUDIT.md](../VOXA_RELEASE_AUDIT.md). Keep it off until Baheem has reviewed them.

## How it works

- The app follows the RevenueCat entitlement `voxa_plus`. Buying uses the Voxa account ID, so Plus follows the account.
- The server does not trust the app. When someone's free practice is used up, it asks RevenueCat whether they have Plus (`supabase/functions/_shared/plus.ts`). If RevenueCat can't answer, the person is asked to try again rather than told they are on the free plan.
- The app also remembers on the phone that the free practice is done, so it can offer Plus before someone types a line. The server has the final say.
- The Plus screen gives the date a free trial ends before someone starts it. Members see when their plan renews or ends, can set a reminder 48 hours before a trial ends, and can open the store to change or cancel.
- With no plans to sell, every link to the Plus screen is hidden.

## Before anyone can buy

1. App Store Connect: the three plans below are ready to submit. Replace their blank review screenshots with one of the Plus screen, have the Paid Apps agreement active, and submit them with a new app version.

   | Plan | US price | New subscribers |
   |---|---|---|
   | Weekly | $2.99 | First week $0.99 |
   | Monthly | $7.99 | |
   | Yearly | $49.99 | 7-day free trial |

   Apple allows one introductory offer per person across all three, so someone who takes the $0.99 week can't also use the yearly trial. The app hides an offer the person can't use.
2. RevenueCat: the current offering holds only the plans to sell.
3. Supabase secret `REVENUECAT_SECRET_KEY`: a RevenueCat **v2** secret key with only `customer_information:customers:read`. Without it, members pay and still can't practice.
4. Deploy `ai-chat-coach` and `elevenlabs-tts` together, **right after the new app version is live on the App Store**. Until then, members get the old daily limits instead of the Plus ones. The deploy ends daily free practice for everyone, and the version people have today has no way to buy Plus.
5. Groq must be on a paid plan. The free plan's daily requests are shared by everyone.
6. Buy, cancel, restore and expire a plan with a sandbox account on a real iPhone.

## A/B tests

Each version of a test is a RevenueCat offering, split by RevenueCat Experiments. An offering's metadata changes the app without an update:

| Key | Values | Effect |
|---|---|---|
| `open_after_first_practice` | `true` | Opens the Plus screen once, when someone with an account closes their first recap |
| `default_plan` | `annual`, `monthly`, `weekly` | The plan selected first |

Without metadata the screen never opens by itself and the yearly plan is selected. Prices, trials and which plans are shown come from the offering's products.

RevenueCat receives a view each time the screen opens. PostHog receives `paywall_viewed`, `plan_purchase` (with whether it was a trial) and `plan_restore`, with the offering and the place the person came from (`free_practice_used`, `recap`, `after_first_practice` or `profile`).

New users needed in total, for two versions at 95% confidence and 80% power:

| Share of new users who pay | Total |
|---|---|
| 2% against 4% | about 2,300 |
| 2% against 3% | about 7,700 |
| 2% against 2.4% | about 42,000 |

Decide the length before starting, and don't stop early because one version is ahead.

### Do people come back?

A version that sells more but makes people quit does not win. Practicing again now needs Plus, so count opening the app, not finishing another practice. For everyone who finishes a first practice, compare the share in each version who open Voxa on a later day within 7 days. In PostHog, start from `text_session_completed` split by its `offering`, which is recorded for everyone, and count a return on any later screen view.

- Wait until the last person counted has had their full 7 days.
- Keep the current version if clearly fewer people come back, even when the new one sells more.
- About 2,300 people is enough to notice a drop from 20% to 15%, not a smaller one. If the result is unclear, say so.
