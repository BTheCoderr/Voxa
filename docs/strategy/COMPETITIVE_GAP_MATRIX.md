# Gaps and where Voxa stands

Built from [COMPETITOR_REVIEW_EVIDENCE.csv](COMPETITOR_REVIEW_EVIDENCE.csv). Read the limits in [COMPETITOR_RESEARCH.md](COMPETITOR_RESEARCH.md) first.

## Complaint counts, reviews of 3 stars or fewer

One review can count in several rows. Compare down a column, not across: the samples differ too much.

| Theme | Speak | Praktika | Loora | ELSA | Talkpal | Duolingo | Babbel | Busuu | Memrise | HelloTalk | Jumpspeak | All |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Low reviews read | 3 | 65 | 10 | 35 | 17 | 156 | 22 | 34 | 57 | 30 | 19 | 448 |
| Billing, trial, refund, cancel | 1 | 21 | 5 | 18 | 6 | 62 | 7 | 15 | 20 | 9 | 13 | 177 |
| Support | 1 | 10 | 2 | 7 | 1 | 38 | 3 | 10 | 20 | 9 | 4 | 105 |
| Content | 0 | 11 | 3 | 5 | 2 | 33 | 11 | 6 | 17 | 0 | 0 | 88 |
| Bugs, lost progress, slow replies | 1 | 13 | 5 | 6 | 1 | 30 | 1 | 5 | 18 | 1 | 2 | 83 |
| Price or locked features | 0 | 7 | 3 | 8 | 2 | 24 | 0 | 6 | 9 | 6 | 9 | 74 |
| Games and ads | 0 | 1 | 1 | 2 | 1 | 48 | 2 | 3 | 2 | 2 | 1 | 63 |
| Language or dialect coverage | 0 | 16 | 1 | 1 | 2 | 27 | 6 | 1 | 2 | 1 | 1 | 58 |
| Repetitive or unnatural | 1 | 11 | 4 | 5 | 1 | 14 | 3 | 3 | 8 | 0 | 3 | 53 |
| Wrong level | 0 | 17 | 1 | 3 | 5 | 12 | 1 | 1 | 4 | 0 | 2 | 46 |
| Speech recognition | 1 | 13 | 2 | 7 | 1 | 8 | 3 | 0 | 1 | 0 | 1 | 37 |
| Corrections | 1 | 7 | 3 | 2 | 3 | 16 | 0 | 1 | 2 | 0 | 2 | 37 |
| Unclear progress | 0 | 3 | 1 | 4 | 1 | 8 | 3 | 1 | 2 | 0 | 0 | 23 |

## Weakness database

Grouped and without duplicates. **Count** is low reviews in all apps. **Impact** and **cost to run** are our judgement: nobody outside those companies has their retention data. "Verified" means the reviews were read on a public page. It doesn't mean the competitor still has the problem.

| # | Complaint | Apps, latest dated example | Category, count | Severity | Who it hurts | Retention / subscription impact | Voxa today | Proposed solution | Effort / cost to run | Confidence, status |
|---|---|---|---|---|---|---|---|---|---|---|
| W1 | Charged after a trial or renewal they didn't expect | Duolingo, Jumpspeak, Loora, Talkpal, Busuu, Babbel (R0477, 2026-12-18) | Billing, 177 | High | Anyone trying a paid plan | Medium / high | Exact price and trial end date before buying | Reminder before a trial ends, renewal date in Profile. **Built** | Small / none | High, verified |
| W2 | Can't find how to cancel | Praktika, Busuu, Jumpspeak (R1083, 2026-12-17) | Billing, 84 (within W1) | High | Paying members | Low / high | "Change or cancel plan" in the app | **Built** | Small / none | High, verified |
| W3 | Nobody answers support | Duolingo, Memrise, ELSA, Praktika (R0379, 2026-12-29) | Support, 105 | High | Paying members | Medium / high | One email address | Answer within two working days, and say so only once it is true | Small / your time | High, verified |
| W4 | Beginner is lost and can't get help in their language | Praktika, Talkpal (R0018, 2026-12-22) | Level, 46 | High | Beginners in Spanish and Mandarin | High / medium | Coach level can be changed mid-practice. Translation waits for the server update | "Show in English" under a reply. **Built, server not updated** | Medium / low | Medium, verified |
| W5 | Placed at the wrong level | Praktika, Duolingo (R0375, 2026-12-29) | Level (within W4) | Medium | New users | High / medium | Self-chosen level | One tap to change it before or during practice. **Built** | Small / none | Medium, verified |
| W6 | Correct speech marked wrong | Praktika, ELSA, Babbel (R0379, 2026-12-29) | Speech, 37 | High | Accented speakers | High / medium | No scoring, so no false scores. Dictated text can still be wrong | The coach leaves likely dictation slips alone. **Built, server not updated** | Small / none | Medium, verified |
| W7 | Corrections wrong, too long or late | Duolingo, Praktika, Loora (R0310, 2026-07-20) | Corrections, 37 | Medium | Intermediates | Medium / medium | 0 to 2 short corrections with a reason | Let people say the improved line again. **Proposed** | Medium / low | Medium, verified |
| W8 | Same questions again and again | Loora, Praktika, Speak (R0402, 2026-12-20) | Repetition, 53 | Medium | Regular users | High / medium | The same first line per situation | Own situation is **built**. Several opening lines **proposed** | Small / none | Medium, verified |
| W9 | Topics don't match real life | Duolingo, Busuu, Loora (R0337, 2026-06-29) | Content, 88 | Medium | Adults with a goal | Medium / medium | 9 situations | "What are you preparing for?" **Built** | Small / none | Medium, verified |
| W10 | Lost progress or lost session | ELSA, Memrise, Duolingo (R0977, 2026-09-30) | Bugs, 83 | High | Everyone | High / medium | Finished practice saved to the account | Unfinished practice saved on the phone. **Built** | Small / none | Medium, verified |
| W11 | Games and streak pressure over learning | Duolingo (R0458, 2026-11-23) | Games, 63 with ads | Medium | Adults leaving Duolingo | Medium / low | Quiet streak, optional reminders, no ads | Keep it that way | None / none | High for Duolingo only |
| W12 | Wrong dialect or accent | Praktika, Duolingo, Busuu (R0002, 2026-12-26) | Coverage, 58 | Medium | Spanish and Chinese learners | Medium / low | Mandarin in simplified characters. Spanish region isn't stated | Say which variety is used, then ask people | Small / none | Medium, verified |
| W13 | Forgets earlier chats | Loora, Praktika (R0050, 2026-10-18) | Memory, about 5 reviews | Low | Regular users | Unknown / unknown | Remembers skill patterns, not stories | Wait for our own evidence | Medium / low | Low, verified |

## Advantage matrix

Voxa has an advantage only where the feature is implemented and the evidence holds up. "Unknown" means we didn't check the competitor's app by using it. No competitor subscription was bought.

| Point | Voxa, next version | What reviews suggest about others | Can we say Voxa is better? |
|---|---|---|---|
| Trial end date and reminder | Yes | Surprise renewals at six or more apps | We can say what Voxa does. We can't say others don't do it |
| No scores on pronunciation | Yes | Disputed scores at ELSA and Praktika | No. It is a missing feature as well as an honest choice |
| Practice for your own upcoming moment | Yes | Praktika and Loora already offer custom topics (R0023, R0138, R0326) | No, it is parity |
| No ads or energy limits | Yes | Duolingo has ads and energy | Yes for "no ads" |
| Free use | One full practice | Varies, some give more | No, Voxa is tighter than some |
| Speaking out loud with a live partner | No | Speak, Praktika, Loora and others have it | No, Voxa is behind |
| Languages | 3 | Most have more | No, Voxa is behind |
| Price | $7.99 a month, $49.99 a year | Lower than the five listed prices in the research file | Only as a dated price comparison, checked again before use |
| Evidence that learning improves | None | Rarely shown | No |
