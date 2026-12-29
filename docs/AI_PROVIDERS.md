# AI providers (text practice)

Voxa’s **default** practice mode is **text-first**: low cost, works in Expo Go, no OpenAI Realtime bill.

## Architecture

```
Expo app  →  Supabase Edge Functions  →  Groq / Gemini / ElevenLabs
              (JWT required)              (API keys in secrets only)
```

The mobile app **never** receives `GROQ_API_KEY`, `GEMINI_API_KEY`, or `ELEVENLABS_API_KEY`.

## Providers

| Role | Provider | When |
|------|----------|------|
| Tutor + corrections | **Groq** (primary) | `VOXA_AI_PROVIDER=groq` (default) |
| Tutor fallback | **Gemini Flash Lite** | Groq timeout, rate limit, 5xx, or invalid JSON |
| Optional reply audio | **ElevenLabs** | User taps **Play voice** only |
| Premium live voice | **OpenAI Realtime** | `EXPO_PUBLIC_AI_MODE=voice` (future / experimental) |

## Edge Function: `ai-chat-coach`

**Deploy**

```bash
supabase functions deploy ai-chat-coach
```

**Secrets** (rotate any key that appeared in screenshots or chat):

```bash
supabase secrets set VOXA_AI_PROVIDER=groq
supabase secrets set GROQ_API_KEY="NEW_GROQ_KEY"
supabase secrets set GEMINI_API_KEY="NEW_GEMINI_KEY"
supabase secrets set ELEVENLABS_API_KEY="NEW_ELEVENLABS_KEY"
```

Optional overrides:

```bash
supabase secrets set GROQ_MODEL=openai/gpt-oss-20b
supabase secrets set GROQ_BACKUP_MODEL=openai/gpt-oss-120b
supabase secrets set GEMINI_BACKUP_ENABLED=true   # off by default, see below
supabase secrets set GEMINI_MODEL=gemini-3.1-flash-lite
```

Defaults live in `models.ts`. A secret that names a retired model is ignored in favor of the default.

- **Groq limits:** the free plan allows 100 requests a day per model, shared by every Voxa user. Check your
  organization's limits page before a public release.
- **Gemini:** Google uses content sent to its free tier to improve its products. Turn on the backup only with
  a paid Gemini key, or after the privacy policy and AI permission screen say so.

**Request**

```json
{
  "scenarioId": "coffee_order",
  "learningPath": "business_english",
  "userLevel": "intermediate",
  "messages": [{ "role": "user", "content": "Hello" }]
}
```

**Response**

```json
{
  "reply": "…",
  "corrections": [{ "original": "…", "improved": "…", "explanation": "…" }],
  "encouragement": "…",
  "_meta": { "providerUsed": "groq", "usedFallback": false }
}
```

**Health** (no keys exposed):

```bash
curl "https://<PROJECT_REF>.supabase.co/functions/v1/ai-chat-coach?health=1" \
  -H "Authorization: Bearer <USER_ACCESS_TOKEN>" \
  -H "apikey: <ANON_KEY>"
```

## Client env (`.env`)

```bash
EXPO_PUBLIC_AI_MODE=text
EXPO_PUBLIC_AI_CHAT_COACH_URL=https://<PROJECT_REF>.supabase.co/functions/v1/ai-chat-coach
EXPO_PUBLIC_ELEVENLABS_TTS_URL=https://<PROJECT_REF>.supabase.co/functions/v1/elevenlabs-tts
EXPO_PUBLIC_SUPABASE_URL=https://<PROJECT_REF>.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

Do **not** add `EXPO_PUBLIC_GROQ_API_KEY`, `EXPO_PUBLIC_GEMINI_API_KEY`, or `EXPO_PUBLIC_ELEVENLABS_API_KEY`.

## Fallback behavior

Models are tried in order, about 18s each: `GROQ_MODEL`, then `GROQ_BACKUP_MODEL`, then Gemini if
`GEMINI_BACKUP_ENABLED=true`. With `VOXA_AI_PROVIDER=gemini`, Gemini goes first.

The next model is used after any provider HTTP error (including limits and retired models), a timeout, or
unreadable output. When every model is at its limit the function returns 429 `ai_capacity` with a message
the app shows as is.

## Premium voice (later)

OpenAI Realtime remains in the codebase for **live** voice sessions. Enable with:

```bash
EXPO_PUBLIC_AI_MODE=voice
EXPO_PUBLIC_REALTIME_SESSION_URL=https://<PROJECT_REF>.supabase.co/functions/v1/realtime-session
```

Requires a dev/EAS build with native audio — not Expo Go.

## Diagnostics

Profile → **Diagnostics** shows AI mode, configured URLs, and coach health (`groq: configured`, etc.). Provider keys are **server-side only** — never shown in the app.

See also [ELEVENLABS_TTS.md](./ELEVENLABS_TTS.md) for optional playback.

## Guest limits

The app asks for an account before the first practice, and "Allow anonymous sign-ins" stays off in Supabase. The server still limits guests in case it is turned on: guest accounts cost nothing to create, so the server limits them each day (see [VOXA_PLUS.md](./VOXA_PLUS.md) for every plan):

| Function | Setting | Default |
|----------|---------|---------|
| `ai-chat-coach` | `GUEST_DAILY_MESSAGE_LIMIT` | 12, the last one kept for the recap |
| `elevenlabs-tts` | `GUEST_TTS_DAILY_REQUEST_LIMIT` | 15 |
| `elevenlabs-tts` | `GUEST_TTS_DAILY_CHAR_LIMIT` | 4000 |

Deploy both functions before turning on anonymous sign-ins in Supabase, and keep Supabase's per-IP limit on anonymous sign-ins in place.
