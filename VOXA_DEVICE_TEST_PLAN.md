# Voxa 1.1.0 iPhone test plan

For a person with an iPhone and the 1.1.0 TestFlight build. In TestFlight, check that it says **1.1.0 (10)** or higher before you install. About 60 minutes. Write down the iPhone model, the iOS version and the build number, and take a screenshot of anything that looks wrong.

**What the server does today.** This build talks to the server that today's App Store version uses, and the new server functions aren't on it. So:

- Skip steps marked **S**. They fail until the server is updated, and that is expected. Do them right after the update.
- Everyone gets 20 coach replies a day, also with Plus. The Plus screen says 60. That is expected too.
- Practices are real: they use Groq and ElevenLabs. One pass of this plan is about four practices, or roughly 25 cents of voice and replies by our estimate.

**Voice.** Voxa has no live voice call in this version. "Voice" here means speaking your line, then hearing the coach's reply.

## 1. Opening (5 minutes)

1. Delete Voxa, install the new build and open it. The welcome screen appears within a few seconds.
2. Finish the setup. Home appears.
3. Close Voxa fully and open it again. You are still where you were.
4. Install over the current App Store version, signed in. You stay signed in, and history and streak are there.
5. Turn on Airplane Mode and open Voxa. It opens, and saved phrases work.

## 2. Accounts (10 minutes)

1. Make an account with email, then sign out and in.
2. Sign in with Apple, then with Google.
3. Reset a password from the email link. Voxa opens on the right screen.
4. Delete a test account. With Apple sign-in, Apple asks once more.

## 3. Practice (10 minutes)

1. Start a practice and type a reply. The answer and a correction appear.
2. Tap the microphone. Read both permission questions. Speak, pause for three seconds, and continue. It keeps listening.
3. Change a wrong word in the text, then send it.
4. Say no to the microphone in Settings. Typing still works, and Voxa explains why the microphone doesn't.
5. Play a reply, change the speed and play it again. Try with the silent switch on, with Bluetooth headphones and during music.
6. **S** Tap for a translation, a breakdown and suggested replies.
7. Leave halfway, close Voxa and continue from Home.
8. Finish. The recap and the "before and now" view appear.
9. Turn off the internet in the middle of a reply. Nothing you wrote is lost, and trying again works.

## 4. Practice what's coming (5 minutes)

1. Make a plan for an interview tomorrow and allow the reminder.
2. Check that the reminder arrives, and that tapping it opens the plan.
3. Turn reminders off. None arrive.

## 5. Voxa Plus, with a sandbox account (10 minutes)

1. **S** Use the free practice. The next one offers Plus.
2. Check that prices match App Store Connect, in your currency.
3. Buy monthly. No real money is taken in TestFlight. Profile shows Plus and when it renews, and **S** the coach answers again.
4. Delete Voxa, install it again, sign in to the same account and tap Restore. Plus is back.
   Then sign in to a different Voxa account. It must not show Plus until you tap Restore.
5. Cancel, and let it run out. Plus turns off on the right day.
6. Start the yearly trial with a new sandbox account. The date shown is right.
7. Cancel the payment sheet. Nothing changes, and there is no error.
8. Turn on Airplane Mode, open Voxa fresh and try to buy or restore. Voxa asks you to check your connection, and nothing is charged.
9. **S** After the server update, open the version from the App Store on another phone or account. It still gives practices, and never mentions Plus.

## 6. The ten event links (5 minutes)

Skip this for now: it needs a test build with event previews on. Put the links in Notes and tap each one twice: with Voxa closed, then with Voxa open. The right event opens every time. Repeat one while signed out: after signing in, you return to the event. The links are in [VOXA_EVENT_REGISTRY.md](VOXA_EVENT_REGISTRY.md).

## 7. Reading and access (5 minutes)

1. Set the largest text size. Open Home, a practice, Plus and a plan. Nothing is cut off.
2. Turn on VoiceOver and finish one practice.
3. Turn on Reduce Motion and dark mode.
4. Try the smallest iPhone you can find.

## 8. French and Arabic (15 minutes)

They are hidden for everyone except accounts you mark as testers. To mark one, open the SQL editor in Supabase, put the tester's email in, and run:

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"voxa_language_tester": true}'::jsonb
where email = 'TESTER EMAIL';
```

It must say that one row changed. The tester signs out of Voxa and in again, and the app restarts once with both languages. To end it, run the same with `raw_app_meta_data - 'voxa_language_tester'` after `set raw_app_meta_data =`, and sign out.

**First check that they are hidden:** with an ordinary account, neither language appears in the setup, Profile or Coach settings, even with the iPhone in French or Arabic.

Lessons, the app's own text and the right-to-left layout work with today's server. Steps marked **S** need the updated server with both languages on. Do it once with the iPhone in French and once in Arabic.

1. Open Voxa. The app is in that language. In Arabic everything runs from right to left, including the back arrow and the swipe to go back.
2. Type with that language's keyboard: accents, « », vowel marks, numbers and a name in Latin letters inside an Arabic line. The cursor moves the right way.
3. **S** Dictate five sentences. If the iPhone can't hear that language, Voxa says so and typing works.
4. **S** Play five replies and note the accent you hear.
5. Do one lesson at each level.
6. **S** Practice French with someone you know, then with an official. The coach uses “tu”, then “vous”.
7. **S** Practice English with explanations in French or Arabic.
8. Switch the language you are learning and back. Each keeps its own progress, phrases and mistakes.
9. Repeat step 1 with the largest text size.

## 9. Measurements (5 minutes)

After the other sections, open PostHog and look at the events from this phone.

1. `perf_timing` exists for `startup` with `measured_from: runtime`, `ai_reply`, `voice_playback`, `dictation_start` and `dictation_finish`. Half of the openings send only startup, so reopen Voxa if the others are missing.
2. The numbers feel like what you saw.
3. Open a password reset link with Voxa closed. The `Application Opened` event has no `url`.
4. No event contains anything you said or typed.

## Pass

Everything in sections 1, 2, 3 and 5 has to work before the App Store. A crash, a lost practice, a wrong price or a purchase that doesn't turn on Plus stops the release. Section 8 only decides whether French and Arabic can open.
