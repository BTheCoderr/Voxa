# Voxa redesign plan

Branch: `redesign/voxa-v2`  
Base: `origin/main` at `7c023c1`  
Handoff: `design-handoff/`

## Goal

Port the approved plum / ivory / apricot identity and the nine primary screens into the existing Expo app without replacing production auth, AI, voice, history, billing wiring, or usage limits.

## Current vs approved

| Area | Current app | Approved design |
| --- | --- | --- |
| Theme | Dark indigo / cyan | Light ivory canvas, plum type, apricot actions, immersive plum practice |
| Tabs | Practice, Progress, Profile | Home, Library, Progress, Profile |
| Home | Scenario library + coach cards | Personalized greeting, one recommended practice, last session |
| Library | Embedded on Practice tab | Dedicated Conversations list with language + Work/Travel filters |
| Onboarding | Welcome → language → goals → level → microphone | Short setup: language + scenario, start practice |
| Practice | Dark glass session UI | Immersive plum, waveform, tap to speak / type instead |
| Feedback | Inline correction chips / recap | Try it again, real corrections only |
| Results | Coach recap | Session complete, one real phrase, next-time note |
| Progress | XP / coach stage heavy | Weekly sessions, elapsed time, recent practice |
| Profile | Account + settings | Setting rows; Plus entry without invented pricing |
| Plus | Not present | Visual modal; no fake products or purchases |

## Implementation strategy

1. Introduce semantic tokens in `constants/theme.ts` and keep legacy `palette` aliases so existing screens inherit the new identity.
2. Restyle shared UI: `VoxaText`, `VoxaButton`, `GradientBackground`, `GlassPanel`.
3. Add reusable pieces: brand header, waveform, practice card, choice row, setting row, week strip.
4. Rebuild Home and add Library. Keep weekly plan, comeback, history, trends, and mastery as secondary routes.
5. Shorten onboarding visually while preserving AsyncStorage keys and microphone disclosure. Do not request mic until voice intent.
6. Restyle text and voice practice in place. Keep `openScenarioPractice`, JWT gates, quotas, and cleanup.
7. Bind feedback and results to real corrections and completed sessions. Never invent scores or phrases.
8. Add a Plus screen that does not invent prices or entitlements. Restore uses RevenueCat only when configured.
9. Track activation and completion with existing PostHog helpers. Do not send transcripts, audio, or raw errors.

## Preservation rules

- Auth deep links stay `voxa://auth/callback`.
- Practice still requires a signed-in session where it does today.
- `EXPO_PUBLIC_AI_MODE` still chooses text vs voice.
- Edge Function contracts and quota codes stay unchanged.
- RevenueCat identity wiring stays; no fake checkout.
- No production database changes, deploys, or EAS builds.

## Validation

Run typecheck, existing tests, Expo Doctor, and visual checks against the handoff boards. Record unverified device-only items in `REDESIGN_REPORT.md`.
