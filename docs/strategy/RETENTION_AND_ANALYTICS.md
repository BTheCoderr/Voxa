# Retention and analytics

## The funnel

PostHog holds app events. RevenueCat is the only correct source for trials turning paid, renewals and expiry.

| Step | Measure | Source | State |
|---|---|---|---|
| Install | `Application Installed` | PostHog | Automatic |
| Onboarding | `onboarding_started`, `onboarding_completed` | PostHog | Ready |
| Account | `sign_up_completed`, `sign_in_completed` | PostHog | Ready |
| First conversation | `text_session_started` | PostHog | Ready. Now carries language, level and whether they wrote their own situation |
| First correction | `correction_received` | PostHog | Ready |
| First completed session | `text_session_completed` | PostHog | Ready. Now carries language, level, Plus and number of lines |
| Needed English | `english_help_shown` | PostHog | New |
| Came back unfinished | `practice_resumed` | PostHog | New |
| Return visit | Any screen view on a later day | PostHog | Ready |
| Saw the Plus screen | `paywall_viewed`, with where from | PostHog, RevenueCat | Ready |
| Trial or purchase | `plan_purchase` with `trial` | PostHog. RevenueCat has the final count | Ready |
| Reminder and cancelling | `trial_reminder_set`, `reminder_opened`, `plan_manage_opened` | PostHog | New |
| Subscription, renewal, expiry | Charts | RevenueCat | Ready once people buy |

**Known gap:** the two sources can't be joined per person, because PostHog is never given the Voxa account id. That is a privacy choice and it matches our App Privacy answers. Compare totals by week. Joining them would need a policy change and a webhook, and isn't worth it yet.

**Privacy rule:** events never carry what someone typed, what they are preparing for, or a correction's text. `own_situation` is only yes or no.

Speed, failures and their link to these steps: [PERFORMANCE_MONITORING.md](../PERFORMANCE_MONITORING.md).

## Set up in PostHog

Not created yet. These use the events above and need no code.

1. **First practice:** `onboarding_completed` → `text_session_started` → `correction_received` → `text_session_completed`, within 1 day. Split by language and level.
2. **Plus:** `text_session_completed` → `paywall_viewed` → `plan_purchase`, within 7 days. Split by where the screen was opened from.
3. **Return:** people with a first `text_session_completed`, then any screen view on days 1, 7 and 30.
4. **Trouble:** `ai_coach_failed` by reason, and crashes, each day.

## What to watch first

| Question | Number | Act when |
|---|---|---|
| Do people reach value? | Started to finished first practice | Under half finish. Watch five people use it before changing anything |
| Are beginners lost? | Same, by level and language | Beginner Spanish or Mandarin is 10 points lower. Check whether they open "Show in English" |
| Does their own situation help? | Return on a later day, with and without | People who write one choose to, so treat any gap as a hint, not proof |
| Is one free practice enough? | `paywall_viewed` to trial | Read with return visits, never alone |
| Do trials feel fair? | Refund rate and cancellations by plan, in RevenueCat | Any plan stands out |

The limits above are starting points we picked, not industry figures. Voxa has too few users to have a baseline.

Return means **opening Voxa on a later day**, because a second practice needs Plus. The sample sizes for an A/B test are in [VOXA_PLUS.md](../VOXA_PLUS.md).

## Engagement isn't learning

Streaks, XP and sessions show use. They don't show that anyone speaks better, so never present them as that. Signals closer to learning:

- The same correction pattern moves from recurring to improving in `correctionMastery.ts`
- Longer, less corrected answers at the same level in the same situation
- The person's own answer to "How did the real conversation go?" (not built)

Even these are hints until compared with people who didn't use Voxa.

## Ways to bring people back

| Exists | Next |
|---|---|
| Opt-in reminders, local-time streaks, come-back card, weekly plan, unfinished practice | Date of the upcoming event, with one reminder to rehearse and one afterwards to ask how it went |
| Recap with one phrase to keep | Start the next practice by reusing that phrase |

Limit reminders to one a day, off by default, and never guilt people for missing one.
