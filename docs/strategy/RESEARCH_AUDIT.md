# What the research recommended, and what became of it

Checked 2026-12-31 against the code on `release/1.1-consolidation`. It covers the [roadmap](PRIORITIZED_ROADMAP.md), the [weakness list](COMPETITIVE_GAP_MATRIX.md) and the ideas from Ayo (ayoships).

“Built” means the code is there and passes a browser or unit test. **None of it has been used on an iPhone, and nothing is live.**

## Built since the research was written

| Finding | What Voxa does now |
|---|---|
| Lost beginners, no help in their language (W4) | Tap for a translation. Explanations and the whole app in French or Arabic, switched off until reviewed |
| Wrong level (W5) | Change the level any time. French and Arabic have real beginner, intermediate and advanced lessons |
| Say it again next to your first try (W7) | “Before and now”, and retry after any correction |
| Same questions every time (W8) | Several openings per situation, recent questions avoided |
| Topics don't fit real life (W9) | Practice what's coming: situation, date, plan and “How did it go?” |
| Lost sessions (W10) | Unfinished practice is kept, now one per language |
| Better correction patterns screen | Repeated mistakes can be heard, saved and said aloud from that screen, for free. Repeated **Arabic** mistakes were never counted before; now they are |
| Streaks that forgive | One missed day is forgiven |
| “Switching from another app” page | Written, with what Voxa can't do. Published only when the pull request is merged |
| Interview search page | Written: five questions with free examples. Same condition |
| Slow connections | Home opens from the phone's own data. Before, it waited for the server |

## Not built, and what each one needs

| Finding | Priority | Waiting for |
|---|---|---|
| Billing and trial text in a real store test (W1, W2) | P1 | A build and a sandbox purchase |
| Translations and dictated lines with the real AI (W4, W6) | P1 | The server update, and approval for a few cents of AI replies |
| “Deploy to production” off in Supabase | P0 | Baheem |
| Answer support within two working days, and say so (W3) | P1 | Baheem's time |
| Say which Spanish and Mandarin people get (W12) | P2 | A Spanish and a Chinese reader |
| Intermediate and advanced lessons for Spanish, Mandarin and Business English (W5) | P2 | Baheem's yes to widen the scope. Today those levels reuse beginner lessons |
| Ask happy people for an App Store rating | P2 | Baheem's yes, and the new version being live |
| Live voice conversation | P3 | A cost test, updated privacy answers and Baheem's yes |
| Memory of personal stories (W13) | P3 | Evidence from our own users |
| Pronunciation scores, hands-free, offline coach | No | Decided against: not reliable or too costly for what they add |

## From Ayo (ayoships)

Read from [their work page](https://ayoships.com/work), [their Block Blast breakdown](https://ayoships.com/breakdowns/block-blast) and an [interview about the breakdowns](https://www.adexchanger.com/mobile/app-decompiler-ayoships-says-no-not-every-app-is-as-manipulative-as-block-blast/). The Instagram reels couldn't be opened, so anything said only there is missing.

| Idea | State |
|---|---|
| Plans and prices that can change without a new build | Built through RevenueCat |
| A test of two Plus screens | Prepared. Needs about 2,300 new users, and Baheem's yes before it starts |
| Judge a test by who comes back within a week, not only by who pays | The app records who opens it again after 1, 7 and 30 days |
| When someone backs out of buying, point to the $0.99 first week | Not built. A good second test, after there is traffic, and only if it says plainly that the price goes to $2.99 |
| A sudden discount for tapping the X | Left out: it is false urgency |
| Tell ad networks about trials | Not built. Needs ad spending, and changes to the privacy policy and App Privacy answers |
