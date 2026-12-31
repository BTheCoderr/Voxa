# Performance monitoring

How Voxa measures speed and connects it with onboarding, practice, return visits and subscriptions. It uses the PostHog project that Voxa already has. Checked 2026-12-31.

**State:** built and tested in a browser with a stand-in for PostHog. **Not live, and never run on an iPhone.** No dashboard has been made yet: the ones below are what to set up.

## What is measured

Each timing is one `perf_timing` event with `metric`, `ms`, `ok` and `sample_rate`.

| `metric` | From | To | Also sent |
|---|---|---|---|
| `startup` | React Native starts loading | The first screen, with the login restored | `measured_from` |
| `startup_usable` | The same | The first screen that shows its content | `screen` |
| `screen` | A screen opens | It shows its content. Leaving earlier is `ok: false`, `reason: left` | `screen` |
| `ai_reply` | The line is sent | The whole answer has arrived | `kind` (practice, review, explain), `learning_path`, `used_fallback` |
| `voice_playback` | Tap on listen, after the AI permission | Sound starts | `cached`, `learning_path` |
| `dictation_start` | Permission is settled | The phone listens | `locale` |
| `dictation_finish` | The microphone is told to stop | The words are final | `locale` |
| `paywall` | The Plus screen opens | Prices are on screen. No plans is `ok: false` | `placement` |

| Other event | When | Carries |
|---|---|---|
| `network_failure` | The coach, voice or account service can't be reached or breaks | `service`, `reason`. No address |
| `practice_interrupted` | Someone leaves the app during a practice | `waiting_for_coach` |
| `practice_returned` | They come back | `away`: under 1, 1 to 10, or over 10 minutes |
| `practice_abandoned` (existing) | They close the practice before the recap | Now also `waiting_for_coach` |

A timing is thrown away when the app was in the background during it, because a sleeping phone isn't a slow one.

`measured_from: runtime` includes React Native's own loading. `javascript` starts later, so don't mix the two in one number. Neither includes the moment between the tap on the icon and React Native: only Apple's own reports in Xcode show that.

## How speed connects with results

These events now carry how the app performed, on every phone and without sampling: `onboarding_completed`, `first_practice_completed`, `text_session_completed`, `practice_abandoned`, `paywall_viewed` and `plan_purchase` (also `plan_restore`).

| Property | Meaning |
|---|---|
| `perf_speed` | `fast` under 3 seconds, `medium` under 8, `slow`, or `unknown`: the middle coach reply in that practice |
| `perf_ai_median_ms`, `perf_ai_slowest_ms` | The numbers behind it |
| `perf_failures`, `perf_interruptions` | How many in that practice |
| `perf_startup_ms`, `perf_paywall_ms` | From this opening of the app |

The 3 and 8 second limits are a guess. Change them in `lib/perf/recorder.ts` once there are real numbers.

A link between speed and results isn't proof of a cause: a bad connection can explain both.

## Privacy

- Only the names and fixed words in `lib/perf/recorder.ts` can pass. Free text has no way in, and tests try to push it through.
- A last filter in `lib/analytics/redact.ts` checks **every** event, also PostHog's own: links, emails, login tokens, keys and texts over 120 characters are removed.
- Never sent: recordings, what someone said or wrote, coach replies, passwords, tokens, email, the Voxa account ID.

**Fixed on the way.** PostHog's own “Application Opened” event includes the link that opened the app. For a password reset or email sign-in link, that link contains the login itself. Voxa now removes it. **Builds with a PostHog key from before this change can still send it.** Practice ids and raw voice-call error texts are no longer sent either.

If such a link was ever opened in an earlier build, search PostHog for `Application Opened` where `url` contains `access_token`, and delete those events. Only Baheem can see that project.

## Cost

PostHog's first [1,000,000 events a month are free](https://posthog.com/product-analytics/pricing). Set a billing limit of $0 there, so it can never charge.

| Limit | Value |
|---|---|
| Share of app openings that send screen, coach, voice and dictation timings | Half (`sample_rate: 0.5`) |
| Always sent, because they are rare or happen once | Startup, Plus screen, failures, interruptions |
| Most measurements from one phone in a day | 230. Each kind has its own limit |
| The same connection failure | Once a minute |
| Most events of any kind from one phone in an hour | 300, so a repeating fault can't run up a bill |

A day with one 12-reply practice adds roughly 20 events. That is an estimate from the code, so check it after the first week.

`EXPO_PUBLIC_PERF_SAMPLE_RATE` changes the share, from 0 to 1. Lower it to 0.1 at around 5,000 people a month. The value is fixed when a build or an update is made. Medians don't change with sampling. For counts, divide by `sample_rate`.

## Dashboards to set up in PostHog

Trends can show the [median and the 95th percentile](https://posthog.com/docs/product-analytics/trends/aggregations) of a number. Use `ms` on `perf_timing`, **always with `ok = true`**, and filter `$app_version` to the version you want.

### 1. Is Voxa fast enough?

| Chart | Set-up |
|---|---|
| Startup | `ms`, median and 95th, `metric = startup_usable`, `measured_from = runtime`, by day |
| Screens | `metric = screen`, broken down by `screen` |
| Coach replies | `metric = ai_reply`, `kind = practice`, broken down by `learning_path`, then by `used_fallback` |
| Voice | `metric = voice_playback`, broken down by `cached` |
| Dictation | `metric = dictation_start` and `dictation_finish`, broken down by `locale` |
| Plus screen | `metric = paywall` |

### 2. What breaks?

| Chart | Set-up |
|---|---|
| Share of coach replies that fail | `perf_timing`, `metric = ai_reply`: `ok = false` divided by all |
| Failures | `network_failure`, broken down by `service`, then `reason` |
| Plus screen without prices | `metric = paywall`, `ok = false`, broken down by `reason` |
| Left while waiting | `practice_interrupted` and `practice_abandoned` where `waiting_for_coach = true` |

### 3. Does speed change what people do?

| Question | Set-up |
|---|---|
| Onboarding | Funnel: `onboarding_started`, `onboarding_completed`, `text_session_started`. For speed, compare `perf_startup_ms` |
| Finishing a practice | `text_session_completed` against `practice_abandoned`, each broken down by `perf_speed` |
| Coming back | Retention: start `first_practice_completed`, return `text_session_started`, broken down by `perf_speed` |
| Subscribing | Funnel: `first_practice_completed`, `paywall_viewed`, `plan_purchase` with `outcome = active`, broken down by `perf_speed` of the first step |

RevenueCat stays the only right source for paid trials and renewals. PostHog can't be matched to a person there, on purpose.

Exact numbers in one table, as an SQL insight:

```sql
SELECT properties.metric AS metric,
       count() AS measured,
       round(quantile(0.5)(toFloat(properties.ms))) AS median_ms,
       round(quantile(0.95)(toFloat(properties.ms))) AS p95_ms
FROM events
WHERE event = 'perf_timing' AND properties.ok = true AND timestamp > now() - INTERVAL 14 DAY
GROUP BY metric
ORDER BY metric
```

This query hasn't been run against the real project. Don't read a 95th percentile from fewer than about 100 measurements.

### First targets

These are goals to argue with, not measurements: startup under 2 seconds in the middle and 4 at the 95th percentile, coach replies 3 and 8, voice 1.5 and 4, Plus prices 1 and 3. Set alerts only after two weeks of real numbers.

## App Store privacy answers

Add one data type **before** a version or update with this goes out:

| Data type | Linked to the person | Tracking | Purposes |
|---|---|---|---|
| Diagnostics: **Performance Data** | No | No | App Functionality, Analytics |

Apple describes it as [“launch time, hang rate, or energy use”](https://developer.apple.com/app-store/app-privacy-details/). “Other Diagnostic Data” covers failures, so tick it too: not linked, same purposes. Crash Data and Product Interaction are already on the list and don't change.

The privacy policy in the app and on the website now names speed and connection problems. The website one is published only when the pull request is merged.

## New build, or an update?

Voxa's updates reach only builds with [the same version number](https://docs.expo.dev/eas-update/runtime-versions/) (`runtimeVersion: appVersion`) and channel. Everything in this change is JavaScript and uses parts that are already in the app.

| Works as an update to a 1.1.0 build | Needs a new native build |
|---|---|
| All timings and events above | Freezes and dropped frames |
| The link and token fix | Crashes in Apple's or Google's own code |
| Sampling, limits and what is sent | Time before React Native starts |
| `perf_*` on results | Wi-Fi or mobile connection type (`expo-network`) |
| Privacy text in the app | Phone model (`expo-device`) |
| | A privacy manifest that lists the collected data |

- **A build older than 1.1.0 can't receive it.** Those people get it with the App Store version.
- If the build being uploaded now is 1.1.0, it doesn't contain this, but an update could add it. That needs Baheem's yes, and the privacy answers first.
- Run such an update with [`--environment production`](https://docs.expo.dev/eas/environment-variables/usage/), or the PostHog key can be missing and nothing is measured.
- **Server:** splitting the wait into Groq's time and the connection's time needs a change to `ai-chat-coach`, not a build. It isn't built.

## Checks

- `tests/performance.test.mjs`: allowed values, sampling, limits, percentiles, milestones, links and tokens.
- `npm run test:performance`: a browser goes through onboarding, a password link, a practice, a failure and the Plus screen, and reads everything that would reach PostHog. It fails if something is missing, or if a typed line, a reply, an email or a token is in it.
- Not checked anywhere yet: voice and dictation timings and `measured_from: runtime`, which exist only on a phone. See section 9 of [the iPhone test](../VOXA_DEVICE_TEST_PLAN.md).
