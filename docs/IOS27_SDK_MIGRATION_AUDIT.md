# iOS 27 SDK / Xcode 27 App Store requirement — Voxa audit

**Date:** 2025-12-28  
**Branch:** `redesign/voxa-v2`  
**Constraint:** Audit and patch alignment only — no EAS production build, no App Store submit, no blind major SDK jumps.

## Executive summary

| Window | Apple rule | Voxa today (Expo SDK 54) | Gap |
|--------|------------|---------------------------|-----|
| **Now → Mar 2027** | Uploads must use **Xcode 26+** and **iOS 26 SDK+** ([Apple upcoming requirements](https://developer.apple.com/news/upcoming-requirements/), in effect since 2026-04-28) | EAS `ios.image` unset → **`auto` → `sdk-54` → `macos-sequoia-15.6-xcode-26.0`** ([Expo infrastructure](https://docs.expo.dev/build-reference/infrastructure/)) | **Compliant** for current rule |
| **From Apr 2027** | Uploads must use **iOS & iPadOS 27 SDK+** (built with **Xcode 27**) ([Submitting to the App Store](https://developer.apple.com/app-store/submitting/)) | Same EAS default builds with **iOS 26 SDK** (Xcode 26.0) | **Not compliant** after deadline without SDK + image upgrade |
| **iOS 27 runtime** | Apps built with iOS 27 SDK must use **UIKit scene lifecycle** or they **fail to launch** on iOS 27 ([EAS infrastructure note](https://docs.expo.dev/build-reference/infrastructure/), [SDK 57 changelog](https://expo.dev/changelog/sdk-57)) | No `expo-build-properties`; SDK 54 default templates | Must plan **SDK 58** or **SDK 57 + `ios.enableSceneSupport`** before shipping an iOS 27–SDK binary |

**Recommended target for the April 2027 rule:** **Expo SDK 58** (RN 0.88, scene lifecycle by default, EAS `sdk-58` → Xcode 27.1). Use **SDK 57** only as a staged stepping stone if you want a smaller RN jump (0.81 → 0.86) before 0.88.

---

## Phase 0 — SDK 54 patch alignment (done locally)

`npx expo install --fix` was run to resolve version drift against the installed Expo SDK:

| Package | Before | After |
|---------|--------|-------|
| `expo` | ~54.0.34 | **~54.0.37** |
| `expo-asset` | ~12.0.13 | **~12.0.14** |
| `expo-constants` | ~18.0.13 | **~18.0.14** |
| `expo-font` | ~14.0.11 | **~14.0.12** |
| `expo-router` | ~6.0.23 | **~6.0.24** |
| `expo-updates` | ~29.0.17 | **~29.0.20** |

**Verification (post-fix):**

- `npx expo-doctor` — **17/17** checks passed  
- `npm run typecheck` — pass  
- `npm test` — **46/46** pass  

**Note:** If Expo CLI was running on port 8081 during install, restart dev servers after pulling these dependency changes.

**Not changed (intentionally):** React **19.1.0**, React Native **0.81.5**, `react-native-purchases` **^10.1.1**, `@edkimmel/expo-audio-stream` **^0.4.2**, New Architecture (`newArchEnabled: true` in `app.json`).

---

## Current stack snapshot

| Layer | Version | Notes |
|-------|---------|--------|
| Expo SDK | **54** | Maintenance ~through **Sep/Oct 2026** per [SDK 57 cadence notes](https://expo.dev/changelog/sdk-57) |
| React Native | **0.81.5** | SDK 54 pin |
| React | **19.1.0** | SDK 54 pin |
| Reanimated / Worklets | **~4.1.1** / **0.5.1** | Hot path for practice UI; SDK 57+ bumps Reanimated 4.3→4.5 and worklets 0.8→0.10 — **retest animations after any SDK jump** |
| EAS iOS image | **`auto` (implicit)** | Resolves to **`sdk-54`** → Xcode **26.0**, iOS **26** SDK |
| Dev client | `expo-dev-client` ~6.0.21 | Rebuild required after any native SDK upgrade |

---

## EAS build images (iOS) relevant to Voxa

From [Expo build infrastructure](https://docs.expo.dev/build-reference/infrastructure/) (Nov 2026 doc revision):

| Alias / image | Xcode | Use when |
|---------------|-------|----------|
| **`sdk-54`** / `macos-sequoia-15.6-xcode-26.0` | 26.0 | **Current Voxa** — meets **iOS 26 SDK** rule |
| **`sdk-57`** / `macos-tahoe-26.5-xcode-26.6` | 26.6 | Expo **SDK 57** (RN **0.86**); not sufficient alone for **Apr 2027** iOS **27** SDK rule |
| **`sdk-58`** / `macos-tahoe-26.6-xcode-27.1` | **27.1** | Expo **SDK 58** (RN **0.88**); **meets Apr 2027** + scene lifecycle default |
| **`macos-tahoe-26.6-xcode-27.2`** | **27.2** | Pin latest Xcode 27 when validating before submit |

**Do not set `ios.image: latest` on SDK 54** — `latest` tracks newest images (Xcode 27) and can break older SDK native builds.

Example **future** `eas.json` snippets (apply only when on matching SDK — not now):

```json
"production": {
  "ios": {
    "image": "sdk-58"
  }
}
```

---

## Dependency risk matrix

### Native audio (high touch)

| Package | Role in Voxa | SDK 54 | Upgrade risk |
|---------|----------------|--------|----------------|
| `expo-audio` | Voice session audio mode (`useVoxaVoiceSession.ts`) | Plugin in `app.json` | Medium — retest mic + playback each SDK |
| `expo-av` | ElevenLabs TTS playback (`lib/tts/elevenLabsTts.ts`) | Autolinked | Medium — consider migrating TTS fully to `expo-audio` over time |
| `@edkimmel/expo-audio-stream` | Realtime capture stream (`lib/realtime/audioStreamModule.ts`) | Config plugin; **not in Expo Go** | **High** — community module, `peerDependencies: { expo: '*' }`; **must build dev client + device test** on SDK 57/58; watch upstream for RN 0.86/0.88 |

### Notifications

| Package | Role | Notes |
|---------|------|--------|
| `expo-notifications` | Local retention reminders (`lib/retention/reminders.ts`) | Dynamically imported; **not** listed as an Expo config plugin |
| `./plugins/stripPushEntitlement.js` | Removes `aps-environment` for **Ad Hoc** dev without push capability | **Production remote push** would need a **profile-split** strategy: enable push entitlement + APNs only on **production** builds, keep strip for **development** internal builds |

### RevenueCat

| Package | Role | Compatibility |
|---------|------|----------------|
| `react-native-purchases` **^10.1.1** | `lib/purchases/revenuecat.ts`, `app/(app)/plus.tsx` | Peers: `react-native >= 0.73` — fine on 0.81 today. On SDK **58** / RN **0.88**, run RevenueCat’s current install guide and a **sandbox IAP** regression; watch CocoaPods / Xcode 27 notes in [RevenueCat RN docs](https://www.revenuecat.com/docs/getting-started/installation/reactnative). **Do not** bump major versions without a dedicated IAP test pass. |

### Analytics

| Package | Role | Notes |
|---------|------|--------|
| `posthog-react-native` **^4.45.6** | `lib/analytics/posthog.tsx` | Optional peers include several `expo-*` packages for device context; key is optional via env — verify SDK upgrade doesn’t require adding `expo-application` / `expo-device` if you expand tracking. |

### Animations

`react-native-reanimated` + `react-native-worklets` — [SDK 57 known regressions](https://expo.dev/changelog/sdk-57) required **`expo@57.0.17+`** for Hermes startup/memory fixes. **Voxa must not land on SDK 57 below 57.0.17** if/when upgrading.

---

## Migration plan (no execution in this audit)

### Milestone A — Stay on SDK 54 (now → ~Q1 2027)

**Goal:** Ship TestFlight / production fixes on a known stack while meeting **today’s** iOS 26 SDK rule.

1. Commit **patch-only** `package.json` / `package-lock.json` when ready (separate from UI/coach work if desired).  
2. Keep EAS **`auto`** or explicitly pin **`sdk-54`** for reproducibility.  
3. Rebuild **dev client** after any native dependency change.  
4. Monitor Expo SDK 54 end-of-critical-fixes (~Sep/Oct 2026).

### Milestone B — Staged upgrade to SDK 57 (optional bridge)

**Goal:** RN **0.81 → 0.86**, React **19.1 → 19.2**, without jumping straight to 0.88.

1. Create upgrade branch; follow [Expo SDK 57 changelog](https://expo.dev/changelog/sdk-57) (`npx expo install expo@^57 --fix`, `expo-doctor`).  
2. Install **`expo@57.0.17` or newer** before trusting Reanimated/worklets.  
3. Delete/regenerate `ios`/`android` if using prebuild, or run `pod install` for bare workflow.  
4. Set EAS `ios.image` to **`sdk-57`**.  
5. **Regression checklist:** voice stream, TTS, text practice, notifications schedule/cancel, RevenueCat offerings, retention bootstrap, deep links (`expo-router`).  
6. If testing **Xcode 27** images early: add **`expo-build-properties`** with **`ios.enableSceneSupport: true`** (SDK **57.0.23+**).

### Milestone C — SDK 58 before April 2027 (App Store compliance)

**Goal:** **iOS 27 SDK** + scene lifecycle for App Store uploads from **April 2027**.

1. Upgrade **SDK 56 → 57 → 58** incrementally (or **54 → 55 → 56 → 57 → 58** if Expo recommends stepping minors — use `expo-doctor` and upgrade skills; avoid skipping doctor failures).  
2. Target [SDK 58](https://expo.dev/changelog/sdk-58): RN **0.88**, scene lifecycle default, safe-area / resizing changes — review practice screens at 375/390/430 widths and **keyboard + safe area** on notched devices.  
3. EAS production: **`"image": "sdk-58"`** (or pin `macos-tahoe-26.6-xcode-27.2` for final QA).  
4. Resolve **push strategy**: conditional `stripPushEntitlement` vs production APNs if remote push is required.  
5. Full **TestFlight** pass; only then bump App Store build.

### Milestone D — Dependency upgrades (only when required by SDK)

| Dependency | When to touch | Action |
|------------|---------------|--------|
| `react-native-purchases` | SDK 57/58 native compile or IAP runtime errors | Bump within **10.x** first; sandbox test |
| `@edkimmel/expo-audio-stream` | Native build failure | Check npm/GitHub releases; fork only if blocked |
| `expo-av` | Deprecation on newer SDK | Port `elevenLabsTts.ts` to `expo-audio` APIs |
| `posthog-react-native` | Peer warnings from doctor | Add optional `expo-*` peers only if features are enabled |

---

## What we explicitly did **not** do

- No EAS build or submit  
- No Expo SDK 55/56/57/58 upgrade  
- No RevenueCat / audio-stream major version bumps  
- No `eas.json` production image change (documented only)  
- No production Supabase / edge deploy  

---

## Quick reference links

- [Apple — Submitting (Apr 2027 iOS 27 SDK)](https://developer.apple.com/app-store/submitting/)  
- [Apple — SDK minimum (Xcode 26 / iOS 26 since Apr 2026)](https://developer.apple.com/news/upcoming-requirements/)  
- [Expo — EAS iOS images & Xcode 27 scene note](https://docs.expo.dev/build-reference/infrastructure/)  
- [Expo SDK 57 — RN 0.86, scene opt-in, worklets fixes](https://expo.dev/changelog/sdk-57)  
- [Expo SDK 58 — iOS 27, RN 0.88](https://expo.dev/changelog/sdk-58)  
- [Expo SDK 54 reference](https://docs.expo.dev/versions/v54.0.0/)  

---

## Suggested next actions (user approval)

1. **Commit** SDK 54 patch lockfile updates (isolated commit).  
2. Schedule **Milestone B/C** work in **Q1 2027** with a dedicated dev-client + device audio/IAP test day.  
3. Before first **Xcode 27** production binary, decide **push entitlement** policy per EAS profile.