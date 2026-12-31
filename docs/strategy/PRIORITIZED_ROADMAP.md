# Roadmap

**What was built since, and what is left:** [RESEARCH_AUDIT.md](RESEARCH_AUDIT.md). The states below are from before 1.1.0.

Each idea is scored 1 to 5 on six things, then weighted to 100: demand 25%, retention 20%, subscriptions 15%, difference 15%, learning 15%, ease and cost 10%. Demand comes from the review counts. The other five are our judgement, so treat a gap of under 5 points as a tie. **Confidence** is about the evidence, not the idea.

| Idea | Demand | Retention | Subs | Different | Learning | Ease | Score | Confidence | Priority |
|---|---|---|---|---|---|---|---|---|---|
| Show the coach's reply in English | 4 | 4 | 3 | 3 | 5 | 4 | **77** | Medium | P1, **built**, server not updated |
| Practice your own situation | 3 | 4 | 4 | 3 | 4 | 5 | **74** | Medium | P1, **built** |
| Change the coach level any time | 4 | 4 | 3 | 2 | 4 | 5 | **73** | Medium | P1, **built** |
| Clear billing and a trial reminder | 5 | 3 | 4 | 3 | 1 | 5 | **71** | High | P1, **built** |
| Live voice conversation | 4 | 4 | 4 | 2 | 4 | 1 | **68** | Medium | P3, needs approval and a cost test |
| Say it again, next to your first try | 2 | 3 | 3 | 3 | 5 | 4 | **63** | Low | P2 |
| Tell the coach a line was dictated | 3 | 3 | 2 | 3 | 4 | 4 | **62** | Medium | P1, **built**, server not updated |
| Several opening lines per situation | 3 | 4 | 2 | 2 | 3 | 4 | **60** | Medium | P2 |
| Better correction patterns screen | 2 | 3 | 3 | 3 | 4 | 4 | **60** | Low | P2 |
| Continue an unfinished practice | 3 | 4 | 2 | 2 | 2 | 5 | **59** | Medium | P1, **built** |
| Streaks that forgive a missed day | 3 | 3 | 2 | 3 | 1 | 5 | **55** | Medium | P2 |
| Memory of past conversations | 1 | 4 | 3 | 3 | 3 | 2 | **52** | Low | P3 |
| "Switching from another app" page | 2 | 2 | 3 | 3 | 1 | 5 | **49** | Low | P2, website |
| Pronunciation scores | 3 | 2 | 3 | 1 | 3 | 1 | **46** | Medium | No |
| Hands-free or offline practice | 2 | 3 | 2 | 3 | 2 | 1 | **45** | Low | No |

## P0: broken, fix before release

| Item | Accepted when | State |
|---|---|---|
| Long messages must not break a practice | A line over the limit, a very long reply and a long goal all send, and the next send works | Done, tested in a browser |
| Duplicate reminders | Scheduling twice leaves one of each | Done, unit tested |
| "Deploy to production" is on in Supabase | Baheem has turned it off, or agreed to the server update first | **Waiting on Baheem** |

## P1: next

| Item | Depends on | Accepted when | We expect |
|---|---|---|---|
| Show in English, built | Server update, a real AI check, a fluent read of the opening lines | A tap under a Spanish or Mandarin reply shows its meaning, and pinyin for Mandarin. It works at every level, uses no extra practice, and says so if it fails. Business English doesn't show it | More beginners finish a first practice |
| Dictated lines, built | Same server update | Punctuation, spelling and capitals in a dictated line are never "corrected" | Fewer wrong corrections |
| Real store test of trial and renewal text | Build 9, sandbox account | Trial date, reminder, cancel and expiry match Apple's own screen | Fewer surprise charges |

**Cost of "Show in English":** the translation can come with the reply, so no extra request. That adds roughly the reply's length again to what the model writes. At about $1 per 1,000 messages today, even doubling it stays near $2 per 1,000. This is an estimate to confirm in testing.

## P2: after there are real users

Several openings, say it again, the correction patterns screen, forgiving streaks, and the switching page. Start with whichever matches the biggest drop in [RETENTION_AND_ANALYTICS.md](RETENTION_AND_ANALYTICS.md).

## P3: bets

- **Live voice.** Needs a current model, a cost per minute measured over at least 20 real sessions, a cap per member, updated privacy answers, and Baheem's yes.
- **Memory.** Only if our own users ask. Off by default, with every saved item visible, editable and deletable.

## Order

1. Build 9 with today's fixes, on a phone
2. Server update and release, in the order in [RELEASE_READINESS.md](RELEASE_READINESS.md)
3. Check Show in English and dictated lines with the real AI, as part of that server update
4. Two to four weeks of real numbers
5. Pick from P2
