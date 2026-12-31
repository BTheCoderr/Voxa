# Implementation tracker

**Newest work: Voxa 1.1.0 on `release/1.1-consolidation`.** Start with [VOXA_RELEASE_BLOCKERS.md](../../VOXA_RELEASE_BLOCKERS.md), then [VOXA_RELEASE_AUDIT.md](../../VOXA_RELEASE_AUDIT.md). French and Arabic: [VOXA_FRENCH_ARABIC_REPORT.md](../../VOXA_FRENCH_ARABIC_REPORT.md). Research findings: [RESEARCH_AUDIT.md](RESEARCH_AUDIT.md). It contains everything below. The rest of this page records the earlier work in pull request 46.

All of the earlier work is on `claude/project-thread-rye9v7`, in [pull request 46](https://github.com/BTheCoderr/Voxa/pull/46). Last updated 2026-12-31.

| Work | State |
|---|---|
| Research, 1,173 reviews | Done |
| 14 strategy documents | Done, waiting for Baheem's read |
| Changes 1 to 7 below | Done in commit `0b7e882`, not on a phone |
| README and architecture corrections | Done |
| 8. Show in English, 9. dictated lines | Built 2026-12-31 with Baheem's approval. **The server part isn't deployed** and needs its own yes |
| Build 9 | Not started. Needs Baheem's approval |

Build 1.0.1 (8) on TestFlight was made from `b823ce3`. It has **none** of the changes below.

Every change below was checked with the type check, 91 unit tests, and a browser run against a mock server. **None was checked on an iPhone.**

## 1. Long messages no longer break a practice (P0)

- **Problem:** one long line or long coach reply made that send, and every later send, fail.
- **Evidence:** found in our own code. Lost sessions are also a common complaint (R0083, R0457).
- **Before:** the server refused any message or goal over its limit, and the app sent them untrimmed.
- **Change:** the app trims messages and the goal to the server's limits and sends only the last 16.
- **Files:** `lib/ai/coachPayload.ts`, `lib/ai/chatCoach.ts`
- **Tests:** `tests/coach-payload.test.mjs`. Browser: a 2,600-character reply followed by two normal sends.
- **Limit:** the coach sees a shortened copy of a very long line. The person still sees all of it.
- **Marketing:** none.

## 2. Continue an unfinished practice (P1)

- **Problem:** a call or a closed app lost the conversation.
- **Evidence:** 83 low reviews mention bugs, lost progress or slow replies.
- **Before:** only finished practice came back.
- **Change:** the conversation is kept on the phone for 24 hours. Home and the practice screen offer to continue or start over.
- **Files:** `lib/practice/unfinishedPractice.ts`, `lib/practice/unfinishedStorage.ts`, practice and Home screens, `lib/auth/AuthContext.tsx`
- **Tests:** `tests/unfinished-practice.test.mjs`. Browser: left, reopened from Home, continued, finished.
- **Limit:** one practice at a time, on that phone only. Removed on finish, sign-out and account deletion.
- **Marketing:** "Pick up where you left off", once live.

## 3. Practice for your own moment (P1)

- **Problem:** set topics don't match real life.
- **Evidence:** 88 low reviews mention content. R0466 and R0896 name real-life fit.
- **Before:** the server already accepted a goal, but people couldn't write one.
- **Change:** an optional "What are you preparing for?" field. The coach uses it for that practice.
- **Files:** `lib/ai/coachPayload.ts`, practice screen
- **Tests:** unit test, and a browser check that the words reach the coach request.
- **Limit:** not checked against the real AI model yet. A note asks people to leave out private details. It isn't saved to the account.
- **Marketing:** the strongest message we have. See [CUSTOMER_ACQUISITION_STRATEGY.md](CUSTOMER_ACQUISITION_STRATEGY.md).

## 4. Change the coach level any time (P1)

- **Problem:** wrong level, most often too hard.
- **Evidence:** 28 of 149 low reviews of AI speaking apps (R0060, R0102, R0129).
- **Before:** the level could only be changed away from the practice.
- **Change:** a tap on "Coach level" before or during practice. The next reply uses it.
- **Files:** practice screen
- **Tests:** browser check that later requests carry the new level.
- **Limit:** the person still picks the level.
- **Marketing:** "Make it easier or harder at any point."

## 5. Trial date and reminder (P1)

- **Problem:** people are charged when they forgot a trial.
- **Evidence:** 177 low reviews are tagged with money themes, and 150 say so plainly (R0477, R0913, R0980).
- **Before:** the screen said "7-day free trial, then $49.99/year".
- **Change:** the exact end date before starting, and an optional phone reminder 48 hours before.
- **Files:** `lib/purchases/plans.ts`, `lib/reminders/plan.ts`, `lib/reminders/reminders.ts`, `app/(app)/plus.tsx`
- **Tests:** `tests/plus-plans.test.mjs`, `tests/reminder-plan.test.mjs`. Browser with a simulated store.
- **Limit:** the reminder needs notification permission and stays on that phone. Dates come from Apple only after a real purchase.
- **Marketing:** "Know when your trial ends before you start."

## 6. Plan status and cancelling in the app (P1)

- **Problem:** people can't see or stop their plan.
- **Evidence:** 84 low reviews are tagged with cancelling (R0902, R1083).
- **Before:** a link straight to the App Store.
- **Change:** Profile shows the renewal or end date, and any failed payment. The Plus screen has "Change or cancel plan".
- **Files:** `lib/purchases/revenuecat.ts`, `lib/purchases/plans.ts`, `app/(app)/plus.tsx`, `app/(app)/(tabs)/profile.tsx`
- **Tests:** status wording is unit tested. The member screen was seen in a browser with made-up data.
- **Limit:** Apple does the cancelling.
- **Marketing:** a trust point, not a headline.

## 7. No duplicate reminders (P0)

- **Problem:** rescheduling could leave two of the same reminder.
- **Evidence:** found in our own code.
- **Change:** each reminder has a fixed id, so a new one replaces the old one.
- **Files:** `lib/reminders/reminders.ts`
- **Tests:** the schedule is unit tested. Real notifications need a phone.
- **Marketing:** none.

## 8. Show in English (P1)

- **Problem:** beginners get lost when the coach writes only Spanish or Mandarin.
- **Evidence:** 28 of 149 low reviews of AI speaking apps are about level. R0018, R0217 and R0304 name missing help or translation.
- **Before:** corrections were explained in English, but the coach's own lines had no translation.
- **Change:** a "Show in English" tap under each Spanish or Mandarin coach line, with pinyin for Mandarin. It also covers the opening line, the instructions and the suggested first reply. Hidden until tapped.
- **Files:** `components/practice/EnglishHelp.tsx`, `components/conversation/TextMessageList.tsx`, `components/practice/ScenarioStarterCard.tsx`, `lib/practice/scenarioStarter.ts`, practice screen, `supabase/functions/ai-chat-coach/replyHelp.ts` and its prompt, index and provider files
- **Tests:** `tests/reply-help.test.mjs`. Server run locally with a pretend AI. Browser: opener, reply, resume, a server without the feature, and Business English.
- **Cost:** no extra request, and nothing taken from the free practice. The reply is longer, which costs a little more. Older app versions don't ask for it.
- **Limit:** no real AI model has written these translations yet, so their quality and the pinyin are unchecked. The built-in opening lines were written by Claude and need a fluent speaker's read. Until the server is updated, only the built-in lines have the tap. History doesn't keep translations.
- **Marketing:** "Stuck? See it in English", once live and checked.

## 9. Dictated lines (P1)

- **Problem:** dictation slips were corrected as if the person made them.
- **Evidence:** R0197 describes speech being judged as writing.
- **Change:** the coach and the recap are told not to correct punctuation, capitals, spacing, missing accents or likely mishearings. The app can't tell dictation from typing, so this applies to everyone.
- **Files:** `supabase/functions/ai-chat-coach/prompts.ts`
- **Tests:** the rule is in both prompts. How well the AI follows it is untested.
- **Limit:** someone who wants accent marks corrected won't get that.
- **Marketing:** none.
