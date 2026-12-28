# Expo SDK modernization — `upgrade/voxa-expo-sdk`

**Target:** Latest stable **[Expo SDK 58](https://docs.expo.dev/versions/latest/)** (React Native **0.88**, React **19.3**) for **iOS 27 / Xcode 27** App Store requirements (April 2027).

**Branch:** `upgrade/voxa-expo-sdk` (from `redesign/voxa-v2` @ `9f405c5` preservation commit)

## Upgrade path (incremental)

| Step | Commit | Expo | RN | Reanimated | Worklets | Doctor |
|------|--------|------|-----|------------|----------|--------|
| Baseline | `9f405c5` | 54.0.37 | 0.81.5 | ~4.1.1 | 0.5.1 | 17/17 |
| SDK 55 | `05883fb` | ^55 | 0.83.10 | 4.2.1 | 0.7.4 | 18/18 |
| SDK 56 | `f75054c` | ^56 | 0.85.3 | 4.3.1 | 0.8.3 | 18/18 |
| SDK 57 | `fcd8f04` | ^57.0.17 | 0.86.3 | 4.5.1 | 0.10.1 | 18/18 |
| SDK 58 | `f9f70e6` | ~58.1.5 | 0.88.2 | 4.7.1 | 0.13.3 | 18/18 |

Each step: `npx expo install expo@<sdk>` → `npx expo install --fix` → `npm run typecheck` → `npm test` → `npx expo-doctor`.

## Compatibility notes

### Preserved

- **Design / screens** — no intentional UI regressions; contrast/audit components retained.
- **Native features** — `expo-audio`, `expo-av` (TTS), `@edkimmel/expo-audio-stream`, `expo-notifications`, RevenueCat, Supabase client.
- **Reanimated web** — `lib/navigation/stackAnimation.ts` disables native stack transitions on **web** (`animation: 'none'`) to avoid layout snapshot `top` crashes.

### Config migrations

- **SDK 55:** Removed `newArchEnabled`, `android.edgeToEdgeEnabled` (New Arch only; edge-to-edge mandatory on Android 16+).
- **SDK 56:** Moved splash to **`expo-splash-screen` plugin** (root `splash` key removed from schema).
- **SDK 57:** Added **`expo-build-properties`** with `ios.enableSceneSupport: true` (UIKit scenes for **Xcode 27**). **Removed on SDK 58** — scene support is built-in and the flag now only logs warnings.
- **SDK 58:** Added optional **`expo-symbols`** (expo-router peer). **`eas.json`** iOS `image: "sdk-58"` on all profiles (Xcode **27.1**, iOS **27** SDK on EAS — **no builds run** in this effort).

### Code fixes (SDK 58 / RN 0.88 types)

- Tab bar icon `color` narrowed for `@expo/vector-icons` + stricter `ColorValue`.
- `FlatList` `ListEmptyComponent` uses `undefined` instead of `null`.
- Text practice `ScrollView` refs use `ElementRef<typeof ScrollView>`.

### Notifications

- `lib/retention/notificationPermissions.ts` — permission grant check across `PermissionResponse` shape changes.

## Verification (local)

| Check | Result |
|-------|--------|
| `npm test` | **48/48** pass |
| `npm run typecheck` | Pass (SDK 58) |
| `npx expo export --platform ios` | Pass → Hermes bundle under `/tmp/voxa-ios-export` |
| `npx expo export --platform web` | Pass (see `/tmp/voxa-web-export`) |
| Playwright nav stress | **Blocked on this Mac** — `npx playwright install chromium` fails (`Playwright does not support chromium on mac13`). Run `scripts/verify-web-reanimated-navigation.mjs` on a supported host or after Playwright adds mac13. Web server on **8081** starts cleanly with SDK 58. |

## Known blockers / follow-ups

1. **Node.js on dev machine** — SDK 56+ packages declare engines **excluding Node 23** (`^22.13`, `^24.3`, `>=26`). EAS images use **Node 22**; use **nvm `22.13.x`** locally to avoid `EBADENGINE` warnings and match CI.
2. **`@edkimmel/expo-audio-stream`** — Community package; **must validate** on a **new dev client** after SDK 58 (`npx expo run:ios` / EAS development build when approved). No upstream RN 0.88 guarantee in npm metadata.
3. **`expo-av`** — Marked unmaintained in React Native Directory; still required for ElevenLabs TTS playback. Plan migration to `expo-audio` when parity is confirmed (not done in this upgrade).
4. **`react-native-purchases`** — Remains **^10.1.1**; sandbox IAP + offerings test on SDK 58 dev client before TestFlight.
5. **Native rebuild** — All native modules changed; **Expo Go is not sufficient**; rebuild dev client before device QA.
6. **No merge / push / EAS build** — Per project constraints; branch is local-only until review.

## iOS 27 readiness

- **Expo SDK 58** + EAS **`sdk-58`** → **iOS 27 SDK / Xcode 27.1** ([infrastructure](https://docs.expo.dev/build-reference/infrastructure/)).
- Scene lifecycle: **`enableSceneSupport`** + SDK 58 defaults → aligned with [App Store April 2027 rule](https://developer.apple.com/app-store/submitting/).

See also: [IOS27_SDK_MIGRATION_AUDIT.md](./IOS27_SDK_MIGRATION_AUDIT.md).