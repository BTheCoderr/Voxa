# Voxa visual review — Expo Web (390×844)

**Date:** 2026-12-28  
**Branch:** `redesign/voxa-v2`  
**Server:** `npx expo start --web --clear` → http://localhost:8081  
**Mockups:** `reference-*.png` (from `design-handoff/boards/`)

## Captured screens

| # | File | Route | Notes |
|---|------|-------|--------|
| 1 | `01-onboarding-welcome.png` | `/welcome` | Scenario selection + Start practice |
| 2 | `02-home.png` | `/` | Adaptive encouragement + plum PracticeCard |
| 3 | `03-library.png` | `/library` | Filters + scenario list |
| 4 | `04-text-practice-sign-in-gate.png` | `/text-practice/job_interview` | **Not signed in** — blocks live practice |
| 5 | — | — | **Feedback/corrections** — requires signed-in text/voice session |
| 6 | — | — | **Session results** — requires completed session |
| 7 | `07-progress.png` | `/progress` | Week strip, coach stage, metrics |
| 8 | `08-profile.png` | `/profile` | Account, difficulty, reminders |
| 9 | `09-voxa-plus.png` | `/plus` | Immersive plum + waveform |
| 10–15 | `10-engagement-*.png` | `/retention-preview` | All six engagement states |

Compare practice/feedback/results to `reference-practice.png` until you sign in on web.

## Mockup comparison (high level)

### Onboarding (`reference-setup.png`)
- **Match:** Brand mark, ivory canvas, “What’s coming up?” hierarchy, ChoiceRow-style list, apricot primary CTA, path picker pill.
- **Gaps:** Mockup uses denser list icons/checkmarks; web rows are text-only chevrons. Profile shortcut in header not shown on welcome (handoff says omit profile on first launch — OK).

### Home (`reference-setup` / practice card)
- **Match:** Ivory background, hero greeting, plum practice card, waveform accent, apricot CTA.
- **Gaps:** Encouragement line can clip on narrow web until hot reload (`VoxaText` wrap fix applied). No tab bar on welcome; home has tab bar (expected).

### Library
- **Match:** Title, language pill, category chips, scenario rows with dividers.
- **Gaps:** Handoff “stacked layers” library icon in tab bar renders as generic Ionicons on web (cosmetic).

### Practice / feedback / results
- **Blocked on web** without Supabase sign-in (by design — AI coach requires auth).
- **Reference:** `reference-practice.png` for immersive plum, waveform, phrase cards, mic control.

### Progress
- **Match:** Week strip, lavender panels, coach stage copy, XP framing.
- **Gaps:** Subtitle line can truncate at right edge on 390px (check after text wrap fix).

### Profile (`reference-account.png`)
- **Match:** Section headers, glass panels, difficulty picker, reminder toggles.
- **Gaps:** Account body copy was clipping horizontally (partially addressed via `VoxaText` flexShrink). Scroll required to see “Adaptive home preview” link.

### Voxa Plus (`reference-account` Plus)
- **Match:** Immersive plum, waveform hero, no fake pricing.
- **Gaps:** CTA area is intentionally placeholder until store products verified.

### Adaptive engagement preview
- **Match:** State-specific encouragement, comeback card for returning/dormant, resume row for at-risk sample.
- **Gaps:** State chips wrap to two lines (acceptable for dev tool). Not in handoff (dev-only).

## Issues found

| Severity | Issue | Status |
|----------|--------|--------|
| High | Text practice / voice require sign-in — cannot capture 05–06 on web anonymously | Documented; sign in via Profile |
| Medium | Body text clipping on web (home encouragement, profile account, sign-in gate) | **Fixed:** `VoxaText` `flexShrink` + centered gate layouts |
| Medium | Half-width canvas on desktop browser | **Fixed:** `app/+html.tsx` `#root` full-width flex |
| Low | Tab icons not custom “layers” asset | Future: use handoff icon |
| Low | Occasional blank/grey flash while HMR reloads | Refresh once if seen |

## Dev overrides vs production

| Control | Production behavior |
|---------|---------------------|
| `getDevEngagementOverride()` | Returns `null` when `!__DEV__` — home uses real signals only |
| `setDevEngagementOverride()` | No-op when `!__DEV__` |
| `/retention-preview` | Redirects to home when `!__DEV__` |
| Profile → “Adaptive home preview” | Link rendered only when `__DEV__` |
| Engagement override in AsyncStorage | Ignored in release builds even if key present |

Analytics: override affects classification only in development when explicitly set; production PostHog events use real `classifyEngagement` inputs. Preview screen does not call `trackEngagementClassification`.

## Interact locally

```bash
cd /Users/beforreal/Desktop/Voxa
npx expo start --web
```

Open http://localhost:8081 — use browser DevTools **390×844**. Sign in on Profile to review practice, corrections, and session recap flows.