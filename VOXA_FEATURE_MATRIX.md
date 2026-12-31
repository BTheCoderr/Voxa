# Voxa 1.1.0 feature matrix

**Tested** means unit tests or a browser run with a stand-in server. **Nothing here has been used on an iPhone yet.** "Server" means the feature needs the new server functions, which are not deployed.

| Feature | State | Needs |
|---|---|---|
| **Practice** | | |
| Text practice, corrections, recap | Tested | |
| Dictation with your own review before sending | Tested without a microphone | iPhone |
| Edit or say a line again before sending, and retry a corrected line | Tested | |
| Before and now, side by side | Tested | |
| Choose how long Voxa waits while you pause, or finish by hand | Tested without a microphone | iPhone |
| Playback speed, replay, listen and repeat | Tested without sound | iPhone |
| Tap for a translation, and a breakdown of any line | Tested | Server, real AI check |
| Suggested replies | Tested | Server, real AI check |
| Coach styles (12), formal or casual | Tested | Server, real AI check |
| Remembers what you worked on, and avoids repeated questions. You can read, change and switch it off | Tested | Server |
| Continue an unfinished practice | Tested | |
| **Practice what's coming** | | |
| Nine situations, context, experience, goal, date and follow-up questions | Tested | |
| A plan of short practices, and "How did it go?" afterwards | Tested | |
| Reminder before the day | Logic tested | iPhone |
| **Coming back** | | |
| Saved phrases with spaced review, also offline | Tested | |
| Weekly goal and summary | Tested | |
| Streak that forgives one missed day | Tested | |
| Changing daily suggestion | Tested | |
| Optional reminders, without guilt | Logic tested | iPhone |
| **Languages** | | |
| Business English, Spanish, Mandarin | Released before, kept | Fluent review of new lines |
| French and Modern Standard Arabic: 15 lessons each, tu and vous, right to left | Tested, **switched off** | Fluent review, real AI, iPhone. [Report](VOXA_FRENCH_ARABIC_REPORT.md) |
| The app itself in French or Arabic | Tested, **switched off** | Fluent review, iPhone |
| Canadian French and spoken Arabic dialects | Instructions built, **switched off** | [Evaluation](VOXA_LANGUAGE_VARIANTS.md) |
| Explanations in another language | Built, English only until switched on | Fluent review |
| **App Store events** | | |
| Ten events with links, steps, progress and recap | Tested, **closed** | Dates. [Event registry](VOXA_EVENT_REGISTRY.md) |
| **Voxa Plus** | | |
| Weekly, monthly, yearly, restore, manage | Tested with a stand-in store | Test purchase on an iPhone |
| Prices from the store in the person's currency | Tested | |
| One free practice per account | Tested | Server |
| Daily free practice | Tested, **switched off** | Baheem's cost decision |
| **Account** | | |
| Email, Apple and Google sign-in | Buttons and flow tested | iPhone |
| Delete account | Handler tested | Apple secrets, deploy |
| **Not in 1.1.0** | | |
| Live voice call with the coach | Off | Its own project |
| Pronunciation scores | Left out on purpose | |
| Saved phrases, plans and coach settings on more than one phone | Kept on one phone only | |
| Haptics, automatic retry, chat onboarding, profile sync | On older branches | Baheem's choice |

## Measured, without private content

| Question | Event |
|---|---|
| Finished onboarding | `onboarding_completed` |
| First practice, and every practice | `first_practice_completed`, `text_session_completed` |
| Left early | `practice_abandoned` |
| Tried a corrected line again | `correction_retried` |
| Situation picked | `scenario_selected`, `preparation_started` |
| Came back after 1, 7 and 30 days | `retention_day_1`, `retention_day_7`, `retention_day_30`: the app was opened on exactly that day |
| Saw Plus, bought or restored | `paywall_viewed`, `plan_purchase`, `plan_restore` |
| Events | `event_viewed`, `event_step_started`, `event_step_completed` |
| Speed, failures and interruptions, and how they relate to results | [Performance monitoring](docs/PERFORMANCE_MONITORING.md) |
| Starting up | `startup_ready`, `startup_unfinished`, `startup_problem` |
