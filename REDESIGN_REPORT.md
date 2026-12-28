# Voxa redesign report

Branch: `redesign/voxa-v2`  
Status: ready for review, not merged, not pushed  
Base: `origin/main` `7c023c1`

## Files changed

### Design system and assets
- `constants/theme.ts`
- `components/ui/VoxaText.tsx`
- `components/ui/VoxaButton.tsx`
- `components/ui/GradientBackground.tsx`
- `components/ui/GlassPanel.tsx`
- `components/ui/ChoiceRow.tsx`
- `components/ui/SettingRow.tsx`
- `components/brand/BrandHeader.tsx`
- `components/practice/Waveform.tsx`
- `components/practice/PracticeCard.tsx`
- `components/practice/CoachRecap.tsx`
- `components/progress/WeekStrip.tsx`
- `lib/ui/appearance.tsx`
- `lib/ui/haptics.ts`
- `assets/images/icon.png`
- `assets/images/splash-icon.png`
- `assets/images/adaptive-icon.png`
- `assets/images/favicon.png`
- `assets/images/mark.png`
- `app.json`
- `package.json` / `package-lock.json` (`expo-haptics`)

### Screens and navigation
- `app/_layout.tsx`
- `app/(app)/_layout.tsx`
- `app/(app)/(tabs)/_layout.tsx`
- `app/(app)/(tabs)/index.tsx`
- `app/(app)/(tabs)/library.tsx`
- `app/(app)/(tabs)/progress.tsx`
- `app/(app)/(tabs)/profile.tsx`
- `app/(app)/plus.tsx`
- `app/(onboarding)/welcome.tsx`
- `app/(app)/conversation/[scenarioId].tsx`
- `app/(app)/text-practice/[scenarioId].tsx`

### Docs and handoff
- `VOXA_REDESIGN_PLAN.md`
- `REDESIGN_REPORT.md`
- `design-handoff/` copied from the approved zip

## Screens completed

| Screen | Status |
| --- | --- |
| Onboarding / scenario selection | Rebuilt as short setup on welcome |
| Personalized home | Rebuilt |
| Conversation library | Added as Library tab |
| Live voice conversation | Restyled immersive; production session logic kept |
| Text practice | Restyled immersive; production coach logic kept |
| Feedback / corrections | Existing correction UI kept and recolored |
| Session results | Existing CoachRecap kept and recolored |
| Progress dashboard | Header and week strip added; existing coach tools kept |
| Voxa Plus | Added without invented prices or entitlements |
| Profile and settings | Restyled; account, privacy, delete, diagnostics kept |

Navigation is now Home | Library | Progress | Profile.

## Existing functionality preserved

- Auth, deep links, and optional local practice
- Supabase conversations, progress, and history
- Text coach, voice realtime, TTS gating, and provider fallback
- Usage limits and sanitized errors
- RevenueCat identity wiring
- Privacy, terms, and account deletion
- Environment variables and server-side secrets
- Existing analytics event names, plus a few non-sensitive activation events

No production database changes, deploys, or EAS builds were made.

## Visual discrepancies

- Practice screens keep production controls such as VoiceOrb, transcript lists, and composer. They are recolored and given the waveform, but they are not a pixel-perfect rebuild of every mockup control.
- Home greeting uses the signed-in email local-part. The app does not store a display name.
- Progress week strip currently marks only the last activity day, not a full week of completed sessions.
- Library Work/Travel filters cover the mapped scenarios. Small talk and Dating appear under All.
- Plus shows no prices because store products are not verified.
- App icon and splash are updated in config. The installed native binary will keep the old icon until a new build.
- Dark appearance tokens exist, but the app currently defaults to the light mockup palette.
- System fonts are used. No custom font files were added.

## Tests performed and actual results

| Check | Result |
| --- | --- |
| `git fetch --all --prune` | Succeeded |
| `git pull --ff-only origin main` | Failed because local `main` had diverged after a remote rewrite. Local `main` was backed up to `backup/local-main-before-sync-2026-12-27` and pointed at `origin/main`. Uncommitted work was stashed. |
| `npm ci` | Succeeded |
| `npm run typecheck` after Expo generated typed routes | Passed |
| `npm test` | 23 passed, 0 failed |
| `npm run check:config` | Passed |
| `npx expo-doctor` | 16/17 passed. Remaining failure is existing Expo SDK 54 patch drift. Dependency PRs were not merged. |
| `npx expo start --dev-client --clear` | Metro started on `http://localhost:8081` |
| Browser visual pass | Not completed. Opening Metro in the browser triggered Expo web SSR and crashed Metro with `window is not defined` from AsyncStorage. Metro was restarted for the dev client. |

## Remaining blockers

- Pixel comparison against the mockups still needs an iPhone or simulator screenshot pass.
- `expo-haptics` is a native module. The current dev client may not include it until a rebuild.
- Icon and splash changes need a native rebuild to appear on device.
- Plus checkout cannot be verified until RevenueCat products exist.
- Web SSR remains broken for this app and should not be used as the review surface.

## Features requiring physical device testing

- First-run setup into a real text or voice session
- Microphone permission timing
- Voice session waveform and cleanup
- Text practice keyboard, send, and recap
- History review from Home
- Sign in, sign out, and delete account
- TTS hidden or shown according to provider readiness
- Haptics on a rebuilt client
- Dynamic Type, VoiceOver, and reduced motion

## Recommendations for production readiness

1. Review the redesign on a physical iPhone against the three boards.
2. Rebuild the dev client so haptics, icon, and splash can be verified.
3. Keep Plus hidden from App Review until products and restore behavior are confirmed.
4. Load a full week of completed sessions for the progress strip.
5. Do not merge dependency PRs as part of this redesign.
6. Do not submit a build until device QA passes.
