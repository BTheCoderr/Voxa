# Bringing the branches together

**Update, later on 2026-12-31:** `release/1.1-consolidation` continues from 46 and contains all of it. It takes 46's place below: merge that one, then close 46 too.

Checked 2026-12-31 against GitHub. **Nothing was merged, closed or deleted.** Every step needs Baheem's yes.

**Short version:** pull request 46 already contains everything meant for release. Merge one thing, then close the rest.

## What is where

| Branch or pull request | Contains | Plan |
|---|---|---|
| [46](https://github.com/BTheCoderr/Voxa/pull/46) `claude/project-thread-rye9v7` | Everything in 45, plus Plus, sign-in, website, today's fixes and these documents | **The release.** Merges into `main` with no conflicts today |
| [45](https://github.com/BTheCoderr/Voxa/pull/45) | Everything in 40, 43 and 44, plus retention work | Fully inside 46 |
| [40](https://github.com/BTheCoderr/Voxa/pull/40), [43](https://github.com/BTheCoderr/Voxa/pull/43), [44](https://github.com/BTheCoderr/Voxa/pull/44) | Redesign, SDK 58, release fixes | Fully inside 46. Close after the merge |
| [41](https://github.com/BTheCoderr/Voxa/pull/41) `upgrade/voxa-expo-sdk` | A separate redesign, 9 commits not in 46 | Not used. Resume was rebuilt. Its text or voice choice, automatic retry and haptics were not brought over. Close, keep the branch |
| [42](https://github.com/BTheCoderr/Voxa/pull/42) | Crash fix for 41, 1 more commit | The same crash is fixed in 46. Close with 41 |
| `feature/voxa-guided-learning-flow` | 9 commits, no pull request | Lessons were brought over. Its longer chat onboarding and profile sync were not. **Keep the branch** |
| `build/ios-preview-0f02da0` | 1 commit that starts an old build | Not needed. Keep until Baheem agrees to delete |
| [17](https://github.com/BTheCoderr/Voxa/pull/17), [30](https://github.com/BTheCoderr/Voxa/pull/30) to [38](https://github.com/BTheCoderr/Voxa/pull/38) | Automatic dependency updates | Expo, React and navigation ones are for the old SDK. Close those. Look at the website and Supabase ones again after the release |
| 20 older `feature/`, `fix/`, `chore/` and `release/` branches | Merged into `main` as pull requests 1 to 9, 20 to 29 and 39 | GitHub shows "extra" commits because they were squashed. Safe to delete later, with Baheem's OK |

## Steps

1. Confirm "Deploy to production" is off in Supabase.
2. Finish the phone test on a build made from 46.
3. Point 46 at `main` instead of 45. Mobile CI then runs on it for the first time.
4. Wait for green checks and Baheem's review.
5. Baheem merges 46 with a **merge commit, not a squash**, so GitHub also marks 45, 40, 43 and 44 as merged or empty.
6. Tag the merge, for example `v1.0.1`.
7. Close 41, 42 and the outdated dependency pull requests, each with a line saying why.
8. Delete branches only after Baheem agrees to a list.

If something goes wrong, revert the merge commit. Don't rewrite `main`.

From then on: one branch and one pull request per release, always pointed at `main`.
