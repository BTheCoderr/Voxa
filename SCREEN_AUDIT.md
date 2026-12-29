# Voxa application-wide UI/UX audit

**Branch:** `redesign/voxa-v2`  
**Date:** 2026-12-28  
**Production build:** stopped (audit-only)  

## Summary

| Metric | Count |
|--------|------:|
| **Routes / modal destinations discovered** | 33 app files → **45 user-facing surfaces** (see inventory) |
| **Surfaces inspected (code)** | 45 + 35 shared components |
| **Surfaces redesigned in this pass** | **22** (theme system + immersive practice + browse shells) |
| **Surfaces still needing work** | **8** (see below) |
| **Rendered verification shots** | **69** (23 routes × 3 viewports) |
| **Accessibility contrast fixes** | Immersive practice text, chat bubbles, corrections, inputs, recap, voice chrome |

**Verification methods**

- **Rendered:** Expo Web + Playwright (`scripts/capture-screen-audit.mjs`) at 375×667, 390×844, 430×932. Open `screen-audit/contact-sheet.html` in a browser (captures in `screen-audit/captures/`, gitignored PNGs).
- **Source-only:** Signed-in AI sessions, active transcript/correction states, quota limit alerts, iOS permission sheets, native keyboard overlap, TestFlight icon/splash.

---

## Phase 1 — Screen inventory

### Core routing (`app/`)

| Surface | Path / trigger | Appearance |
|---------|----------------|------------|
| App boot / splash | `index.tsx` | Ivory + loader |
| Not found | `+not-found.tsx` | Ivory |
| Error boundary | `_layout.tsx` ErrorBoundary | Ivory |

### Authentication

| Surface | Path |
|---------|------|
| Sign in | `/(auth)/sign-in` |
| Magic link / OAuth callback | `/auth/callback` |
| Password recovery | `/auth/recovery` |

### Onboarding

| Surface | Path |
|---------|------|
| Welcome + scenario pick | `/(onboarding)/welcome` |
| Language | `/language` |
| Level / difficulty | `/level` |
| Goals | `/goals` |
| Microphone primer | `/microphone` |

### Main tabs

| Surface | Path |
|---------|------|
| Home (adaptive) | `/(tabs)/` |
| Library | `/(tabs)/library` |
| Progress | `/(tabs)/progress` |
| Profile | `/(tabs)/profile` |

### Practice (per scenario × 9 scenarios)

| Surface | Path pattern |
|---------|----------------|
| Text intro + active session + recap | `/(app)/text-practice/[scenarioId]` |
| Voice intro + live session + recap | `/(app)/conversation/[scenarioId]` |

Scenarios: `job_interview`, `business_meeting`, `networking`, `small_talk`, `airport`, `restaurant`, `customer_support`, `travel`, `dating`.

### Progress & coaching (stack modals)

| Surface | Path |
|---------|------|
| History list | `/history` |
| History detail | `/history/[conversationId]` |
| Trends | `/trends` |
| Mastery | `/mastery` |

Embedded on Home/Progress (not separate routes): `DailyCoachCard`, `WeeklyCoachPlanCard`, comeback nudges, resume row, coach memory, adaptive difficulty.

### Subscription & account

| Surface | Path |
|---------|------|
| Voxa Plus | `/plus` |
| Profile: reminders, difficulty, language, delete account | `/(tabs)/profile` |

### Legal

| Surface | Path |
|---------|------|
| Privacy | `/legal/privacy` |
| Terms | `/legal/terms` |

### Errors, empty, limits

| State | Where |
|-------|--------|
| Loading | `ScreenLoading`, boot index, practice loading gates |
| Empty | `ScreenEmpty`, history, library filters |
| Sign-in gates | Text/voice practice when logged out |
| AI / quota errors | Text practice composer; voice mint errors; chat coach toasts |
| Offline / provider | Edge function error copy in practice screens |

### Development-only

| Surface | Path |
|---------|------|
| Diagnostics | `/debug-health` (hidden on production channel) |
| Retention preview | `/retention-preview` (`__DEV__` redirect in prod) |
| Profile debug link | Retention preview entry (`__DEV__`) |

### Reusable UI (conditional / embedded)

`PracticeModeFraming`, `PracticeModeChooser` (Alert), `CoachRecap`, `TextMessageList`, `TextCorrectionCards`, `LiveTranscriptList`, `CorrectionChips`, `VoiceOrb`, `Waveform`, `BetaDisclaimer`, `ScenarioCard`, progress snapshots, `PracticeLevelPicker`, `LanguagePathPicker`, permission Alert on voice start.

**Total discovered user-facing surfaces:** **45** route-level + **9** scenario variants for practice = **54** practice entry points; **≥80** distinct states when including intro/active/recap/error/loading.

---

## Phase 2 — Issues found (representative)

| Issue | Example | Severity |
|-------|---------|----------|
| Legacy cyan/blue chat bubbles on plum | Customer Support text practice | **Critical** contrast |
| `palette.cyan` / frost panels on immersive | Text intro, voice status panel | Poor contrast |
| `VoxaText` muted on plum via opacity only | Headers + disclaimers | **AA fail** |
| Hardcoded `rgba(56,217,255,*)` pills | Progress cards, sign-in selection | Off-brand |
| TextInput default text on plum | Composer | Unreadable |
| Duplicate long helper copy | Text intro GlassPanel | UX clutter |

---

## Phase 3 — Fixes applied

### Design system

- Added `lib/ui/surfaces.ts` — ivory vs plum semantic colors (accent, bubbles, inputs, corrections).
- Extended `constants/theme.ts` — `pillBg` / `pillBgStrong`; documented `palette.cyan` alias.
- `components/ui/VoxaText.tsx` — immersive muted/caption/lead use **lavender** on plum.
- `components/ui/VoxaTextInput.tsx` — appearance-aware composer fields.
- `components/ui/VoxaButton.tsx` — immersive **subtle** variant (panel + ivory text).
- Navigation theme aligned with `voxaNavTheme` (ivory chrome).

### Immersive practice (restructured, not recolored-only)

- `TextMessageList`, `TextCorrectionCards`, `LiveTranscriptList`, `CorrectionChips` — plum/apricot/lavender bubbles and correction cards.
- `PracticeFocusCard`, `CoachRecap` — removed legacy cyan overlays; use `GlassPanel` + surface accents.
- `text-practice/[scenarioId].tsx` — apricot links, danger on-errors, `VoxaTextInput`, shorter intro copy.
- `conversation/[scenarioId].tsx` — apricot spinners/icons, panel mic control on `colors.panel`.

### Browse / ivory shells

- Replaced legacy cyan tint backgrounds with `palette.pillBg*` across progress, sign-in, coach cards, history detail.
- `ScreenStates`, boot loader — grape spinner on ivory.

### Preserved

All navigation, auth, Supabase, AI, quotas, retention, subscriptions (logic unchanged).

---

## Phase 4 — Rendered verification

| Viewport | Captures |
|----------|---------|
| 375 × 667 | 23 routes |
| 390 × 844 | 23 routes |
| 430 × 932 | 23 routes |

**Contact sheet:** [screen-audit/contact-sheet.html](./screen-audit/contact-sheet.html)  

**Customer Support text practice:** captured as `text-customer-support__*.png` (sign-in gate on web without session; immersive plum gate is readable after contrast pass).

### Not rendered (native / session required)

- Active text chat with messages, thinking row, TTS row, corrections populated
- Session recap with coach review payload
- Voice session: permission prompt, minting, connected orb states
- Quota limit `Alert` copy from live 429
- iOS local notification permission sheet
- RevenueCat purchase sheet (no API key in EAS production)
- Splash screen native asset (static; icons in repo)

---

## Remaining work (priority)

1. **Progress tab metric cards** — consolidate duplicate coach cards; unify progress bar fill to **apricot** (partially grape today).
2. **Auth sign-in** — migrate inputs to `VoxaTextInput`; tighten footer link contrast audit on smallest viewport.
3. **History detail** — immersive vs ivory consistency for transcript replay blocks.
4. **Onboarding `language` / `goals`** — align selected chips with `ChoiceRow` / lavender pattern (still frost pills in places).
5. **`ScenarioCard` / marketing components** — audit if re-exposed in production navigations.
6. **PracticeModeFraming** on profile — verify post-change copy length on 375px width.
7. **Native device pass** — keyboard overlap on text composer, safe-area on modals, haptics (no web equivalent).
8. **Signed-in web or dev client** — capture populated practice + recap for all 9 scenarios.

---

## Accessibility fixes (this pass)

- Plum background body text: ivory + lavender tiers (WCAG AA target for normal text).
- Apricot accents for links/controls on plum (replacing low-contrast grape-on-plum).
- Chat/correction panels: panel/lavender fills instead of legacy blue/cyan.
- Composer: explicit input text/background/border on immersive.
- Reduced reliance on opacity-only muted text on dark surfaces.

---

## Commands

```bash
npm run typecheck
npm test
npx expo start --web --port 8081
node scripts/capture-screen-audit.mjs
```

Open `screen-audit/contact-sheet.html` locally to review all captures.