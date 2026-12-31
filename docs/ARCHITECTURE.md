# Voxa — App architecture

## Product spine

Voxa is **conversation-first**: a typed or dictated practice with the coach is the main experience, with replies read aloud. The realtime voice session is built but switched off (`EXPO_PUBLIC_AI_MODE`). Onboarding exists only to reduce friction into the first practice. Progress (streak, XP) reinforces habit without cartoon gamification.

## High-level layers

| Layer | Responsibility |
|--------|----------------|
| **App (Expo Router)** | Navigation, screen composition, route-level loading states |
| **Design system** | Color, type, spacing, glass surfaces, motion tokens |
| **Feature modules** | Onboarding, scenarios, conversation (realtime), history, progress |
| **Services** | Supabase (auth, data and the `ai-chat-coach` function), Groq with a Gemini backup, ElevenLabs, OpenAI Realtime (off), PostHog, RevenueCat |
| **Sync / offline-first (MVP)** | AsyncStorage for onboarding, local progress and one unfinished practice; Supabase as source of truth when signed in |

## Runtime data flow (voice, switched off)

```mermaid
sequenceDiagram
  participant App as Voxa App
  participant API as Your backend (Supabase Edge)
  participant OAI as OpenAI Realtime API

  App->>API: Request short-lived session (user scoped)
  API->>OAI: Create realtime session (server-side key)
  API->>App: Return client secret / connection config
  App->>OAI: WebSocket + audio in/out (RN)
```

**Important:** publishable/anon keys and end-user devices must not hold your OpenAI **secret**. The app scaffold expects a small server endpoint (e.g. Supabase Edge Function) to mint ephemeral Realtime credentials.

## Navigation map

- **Bootstrap** (`app/index.tsx`): routes to onboarding or main tabs based on local onboarding flag and optional auth.
- **Onboarding stack** (`app/(onboarding)`): welcome → language → level → goals → microphone copy → handoff to sign-in or home.
- **Main shell** (`app/(app)/(tabs)`): home, library, progress, profile.
- **Modals / stacks** (`app/(app)`): scenario detail route, conversation session, history.

## Supabase

The schema is in `supabase/migrations`. Every user-owned table has Row Level Security on `auth.uid()`.

## Observability & monetization

- **PostHog** — funnel: onboarding completion, first session start, session length, subscription state
- **RevenueCat** — the `voxa_plus` entitlement, see [VOXA_PLUS.md](VOXA_PLUS.md) (in `lib/purchases`)

## Security notes

- Never ship `service_role` or OpenAI secret keys in the client.
- Treat transcripts as sensitive; prefer server-side retention policies and minimal logging in analytics.
