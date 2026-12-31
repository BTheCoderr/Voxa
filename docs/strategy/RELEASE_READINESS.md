# Release readiness

**Not ready to release.** The code passes its checks, but nothing in this version has been confirmed on an iPhone, and the steps below are Baheem's to do or approve.

## Checked on 2026-12-31

| Check | Result |
|---|---|
| Type check | Pass |
| Unit tests | 91 of 91 pass |
| App settings check | Pass |
| Browser run with a mock server | Pass: long messages, resume, own situation, level change, Show in English, Home, plan screens |
| Mobile CI on GitHub | **Doesn't run** for PR 46, because it only runs on pull requests into `main`. The checks above were run by hand |
| Lint | The app has no lint script |
| Expo Doctor | 18 of 20 pass. The other 2 couldn't run |
| iPhone: anything at all in build 8 | **No result yet** |
| Real Apple and Google sign-in, sandbox purchase, notifications, sound, dictation | **Not tested** |
| Live server with the new Plus limits | **Not deployed** |

The two Expo Doctor checks that couldn't run need Expo's servers, which this workspace can't reach: the app settings schema and the React Native Directory lookup. Run `npx expo-doctor` on the Mac before the build.

A browser preview shows layout and logic. It proves nothing about sound, dictation, notifications, purchases or Apple sign-in on a phone.

## Needs Baheem

| # | Step | Why |
|---|---|---|
| 1 | Turn off "Deploy to production" in Supabase (Project Settings, Integrations, GitHub) | A merge would otherwise update the live server by itself. People on the current version keep their daily limits either way |
| 2 | Test build 8 on the phone: sign in with Apple and Google, buy a plan with a sandbox account, capture the Plus screen | Apple needs that picture for each plan |
| 3 | Approve build 9 with today's fixes | Build 8 doesn't have them |
| 4 | Replace the Groq key that was pasted in chat, and turn on Groq billing with a limit | The free plan is about 100 requests a day for everyone together |
| 5 | Turn on Google billing for the Gemini backup, and set an ElevenLabs spending limit | Backup and cost control |
| 6 | Set Google's sign-in audience to "In production" | Otherwise only test users can sign in |
| 7 | Save the Apple sign-in key as three Supabase secrets | Deleting an account must also disconnect Apple. See [SOCIAL_SIGN_IN.md](../SOCIAL_SIGN_IN.md) |
| 8 | Make a demo account for Apple's reviewer | Required for review |

## Order for release

1. Steps 1 to 8 above
2. Phone test of build 9 with the list below
3. Redeploy `delete-account` with the Apple secrets
4. Publish the website pages, because Apple checks the privacy and terms links
5. Submit the app with the three plans, set to manual release
6. When approved, release it, then deploy `ai-chat-coach` and `elevenlabs-tts` straight after
7. Buy a plan with a real account and check that practice works
8. Do one practice in Spanish and one in Mandarin. Every coach reply has "Show in English", and the English and pinyin match

Merging to `main` publishes the website. If step 1 is done, it doesn't touch the server.

## Phone test for build 9

- [ ] Delete the app, install, and finish onboarding
- [ ] Install over the App Store version while signed in. History, streak and lessons are still there
- [ ] Practice with typed and dictated lines, with one very long line
- [ ] Write a situation. The coach's questions fit it
- [ ] Change the level mid-practice. The next reply is simpler
- [ ] Tap "Show in English" on a Spanish and a Mandarin opening line. Later replies get it only after the server update
- [ ] Close the app mid-practice, reopen it, and continue from Home
- [ ] Take a phone call while a reply is being read aloud
- [ ] Turn on airplane mode mid-practice. The message can be sent again after reconnecting
- [ ] Purchase tests in [SUBSCRIPTION_AUDIT.md](SUBSCRIPTION_AUDIT.md)
- [ ] Trial reminder: allow notifications, set it, cancel the trial, and check it is gone
- [ ] Sign out and in as someone else. The first person's unfinished practice doesn't show
- [ ] Largest text size and VoiceOver on Home, practice and Plus
- [ ] A small iPhone and an iPad, because Apple reviewed the iPad layout before
