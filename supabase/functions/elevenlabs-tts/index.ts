/**
 * Voxa — ElevenLabs TTS proxy. API key stays server-side only.
 *
 * Secrets:
 *   ELEVENLABS_API_KEY — required (ElevenLabs API key, usually starts with sk_)
 *   ELEVENLABS_MODEL   — optional (default eleven_multilingual_v2)
 *   ELEVENLABS_DEFAULT_VOICE_ID — optional (default Rachel premade voice)
 *   FREE_TTS_REQUEST_LIMIT / FREE_TTS_CHAR_LIMIT — optional, for good for each account
 *   FREE_DAILY_PRACTICE_ENABLED — the same switch as ai-chat-coach; free plays then restart daily
 *   PLUS_TTS_DAILY_REQUEST_LIMIT / PLUS_TTS_DAILY_CHAR_LIMIT — optional, per UTC day
 *                             Defaults are in quota.ts.
 *   OLD_APPS_DAILY_LIMITS — the same switch as ai-chat-coach, for versions before 1.1.0
 *   TTS_DAILY_REQUEST_LIMIT / TTS_DAILY_CHAR_LIMIT — optional, only for those versions
 *   FRENCH_ENABLED / ARABIC_ENABLED and their _DIALECTS — the same switches as ai-chat-coach
 *   REVENUECAT_SECRET_KEY   — optional; without it nobody can go past the free plays
 *
 * GET ?health=1 — safe status (no keys exposed)
 * POST { "text": "Voice test" } — minimal test (scenarioId/learningPath optional)
 *
 * POST requires a signed-in user's access token. `verify_jwt` alone also accepts the
 * public anon key, which ships in the app bundle, so the user is checked in-function.
 */

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

import { usesOldDailyLimits } from "../_shared/appVersion.ts";
import { enabledDialects, isTrackEnabled, LANGUAGE_TRACKS } from "../_shared/languages.ts";
import { lookupPlus, PLUS_CHECK_FAILED_MESSAGE } from "../_shared/plus.ts";
import { consumeTtsQuota, FREE_TTS, FREE_USAGE_DATE, OLD_APPS_TTS_DAILY, PLUS_TTS_DAILY, type TtsLimits } from "./quota.ts";

function envInt(name: string, fallback: number): number {
  const n = Number.parseInt(Deno.env.get(name)?.trim() ?? "", 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

function limitsFromEnv(prefix: string, defaults: TtsLimits): TtsLimits {
  return {
    maxRequests: envInt(`${prefix}_REQUEST_LIMIT`, defaults.maxRequests),
    maxChars: envInt(`${prefix}_CHAR_LIMIT`, defaults.maxChars),
  };
}

async function reserveTtsQuota(userId: string, chars: number, oldApp: boolean) {
  const supabaseUrl = Deno.env.get("SUPABASE_URL")?.trim();
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")?.trim();
  if (!supabaseUrl || !serviceRoleKey) return { decision: "unavailable" as const };
  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const consume = (usageDate: string, limits: TtsLimits) =>
    consumeTtsQuota(async (args) => {
      const { data, error } = await admin.rpc("consume_tts_quota", args);
      return { data, error };
    }, { userId, usageDate, chars, ...limits });

  /** Gives the play back when the provider fails, so a failure never uses one up. */
  const refundOn = (usageDate: string) => async () => {
    const { error } = await admin.rpc("refund_tts_quota", { p_user_id: userId, p_usage_date: usageDate, p_chars: chars });
    if (error) console.warn(JSON.stringify({ event: "elevenlabs_tts_refund_failed", code: error.code ?? null }));
  };

  const today = new Date().toISOString().slice(0, 10);
  // With the daily free practice on, the free plays start again each day too.
  const dailyFree = Deno.env.get("FREE_DAILY_PRACTICE_ENABLED")?.trim().toLowerCase() === "true";
  const freeDate = oldApp || dailyFree ? today : FREE_USAGE_DATE;
  const free = await consume(
    freeDate,
    oldApp ? limitsFromEnv("TTS_DAILY", OLD_APPS_TTS_DAILY) : limitsFromEnv("FREE_TTS", FREE_TTS),
  );
  if (free !== "limited") return { decision: free, refund: refundOn(freeDate) };

  const plus = await lookupPlus(userId, Deno.env.get("REVENUECAT_SECRET_KEY"));
  if (plus === "unknown") return { decision: "plan_check_failed" as const };
  // Older versions have a text for the daily limit only.
  if (plus === "inactive") return { decision: oldApp ? "limited" as const : "free_used" as const };
  return {
    decision: await consume(today, limitsFromEnv("PLUS_TTS_DAILY", PLUS_TTS_DAILY)),
    refund: refundOn(today),
  };
}

const MAX_TEXT_CHARS = 500;
/** Lower cost; works on free-tier API access. */
const DEFAULT_MODEL = "eleven_flash_v2_5";
/** Sarah — premade voice available on free-tier API (Rachel requires paid plan). */
const DEFAULT_VOICE_ID = "EXAVITQu4vr4xnSDxMaL";
const ELEVENLABS_TTS_BASE = "https://api.elevenlabs.io/v1/text-to-speech";

const readEnv = (name: string) => Deno.env.get(name);

type TtsRequest = {
  text: string;
  voiceId?: string;
  scenarioId: string;
  learningPath: string;
  oldDailyLimits: boolean;
  dialect?: string;
  /** Only for the languages behind a switch, so released ones sound as they always did. */
  languageCode?: string;
};

const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-skip-browser-warning",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function errorResponse(message: string, status: number, code?: string): Response {
  return jsonResponse(code ? { error: message, code } : { error: message }, status);
}

class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ValidationError";
  }
}

function safeKeyPrefix(key: string): string {
  const trimmed = key.trim();
  if (!trimmed) return "(empty)";
  if (trimmed.startsWith("sk_")) return "sk_***";
  if (trimmed.length <= 4) return "***";
  return `${trimmed.slice(0, 3)}***`;
}

async function resolveUser(req: Request): Promise<{ id: string } | null> {
  const raw = req.headers.get("Authorization")?.trim();
  if (!raw?.toLowerCase().startsWith("bearer ")) return null;
  const token = raw.slice(7).trim();
  const supabaseUrl = Deno.env.get("SUPABASE_URL")?.trim();
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")?.trim();
  if (!token || !supabaseUrl || !anonKey) return null;

  const client = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  try {
    const { data, error } = await client.auth.getUser();
    if (error || !data.user) return null;
    return { id: data.user.id };
  } catch {
    return null;
  }
}

function getApiKey(): string | null {
  const key = Deno.env.get("ELEVENLABS_API_KEY")?.trim();
  return key || null;
}

function parseBody(raw: string): TtsRequest {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new ValidationError("Invalid JSON body");
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new ValidationError("Body must be a JSON object");
  }

  const o = parsed as Record<string, unknown>;
  const text = o.text;
  const scenarioId = o.scenarioId;
  const learningPath = o.learningPath;
  const voiceId = o.voiceId;

  if (typeof text !== "string" || !text.trim()) {
    throw new ValidationError("`text` must be a non-empty string");
  }
  if (text.length > MAX_TEXT_CHARS) {
    throw new ValidationError(`Text exceeds ${MAX_TEXT_CHARS} character limit`);
  }

  const resolvedScenarioId =
    typeof scenarioId === "string" && scenarioId.trim()
      ? scenarioId.trim()
      : "voice_test";

  const track = LANGUAGE_TRACKS.find(({ id }) => id === (learningPath ?? "business_english"));
  if (!track) {
    throw new ValidationError(`\`learningPath\` must be one of: ${LANGUAGE_TRACKS.map(({ id }) => id).join(" | ")}`);
  }
  const dialects = enabledDialects(track, readEnv);
  const dialect = o.dialect === undefined ? dialects[0] : dialects.find(({ id }) => id === o.dialect);
  if (!isTrackEnabled(track, readEnv) || (o.dialect !== undefined && !dialect)) {
    throw new ValidationError("Voice playback isn't available for this language yet.");
  }

  if (voiceId !== undefined && (typeof voiceId !== "string" || !voiceId.trim())) {
    throw new ValidationError("`voiceId` must be a non-empty string when provided");
  }

  return {
    text: text.trim(),
    voiceId: typeof voiceId === "string" ? voiceId.trim() : undefined,
    scenarioId: resolvedScenarioId,
    learningPath: track.id,
    oldDailyLimits: usesOldDailyLimits(o, readEnv),
    dialect: dialect?.id,
    languageCode: track.switchName ? track.code : undefined,
  };
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

type ProviderErrorInfo = {
  status: number;
  errorCode?: string;
  providerCode?: string;
};

async function readProviderError(res: Response): Promise<ProviderErrorInfo> {
  const status = res.status;
  try {
    const raw = await res.text();
    const json = JSON.parse(raw) as Record<string, unknown>;
    const detail = json.detail;
    if (typeof detail === "object" && detail !== null && !Array.isArray(detail)) {
      const d = detail as Record<string, unknown>;
      const providerCode =
        typeof d.code === "string"
          ? d.code.slice(0, 80)
          : typeof d.status === "string"
            ? d.status.slice(0, 80)
            : undefined;
      if (typeof d.message === "string") {
        return { status, errorCode: d.message.slice(0, 120), providerCode };
      }
      if (providerCode) {
        return { status, errorCode: providerCode, providerCode };
      }
    }
    if (typeof detail === "string") {
      return { status, errorCode: detail.slice(0, 80) };
    }
    if (typeof json.message === "string") {
      return { status, errorCode: json.message.slice(0, 80) };
    }
  } catch {
    /* ignore parse errors */
  }
  return { status };
}

async function callElevenLabsTts(
  apiKey: string,
  voiceId: string,
  model: string,
  text: string,
  languageCode?: string,
): Promise<Response> {
  const url = `${ELEVENLABS_TTS_BASE}/${encodeURIComponent(voiceId)}`;
  return fetch(url, {
    method: "POST",
    headers: {
      "xi-api-key": apiKey,
      "Content-Type": "application/json",
      Accept: "audio/mpeg",
    },
    body: JSON.stringify({
      text,
      model_id: model,
      // Without it, a short French or Arabic line can be read with English sounds.
      ...(languageCode ? { language_code: languageCode } : {}),
    }),
  });
}

function healthResponse(apiKey: string | null): Response {
  return jsonResponse({
    configured: Boolean(apiKey),
    hasKey: Boolean(apiKey),
    mode: "tts",
    keyPrefix: apiKey ? safeKeyPrefix(apiKey) : null,
    defaultVoiceId: DEFAULT_VOICE_ID,
    defaultModel: DEFAULT_MODEL,
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const apiKey = getApiKey();

  if (req.method === "GET") {
    const url = new URL(req.url);
    if (url.searchParams.get("health") === "1" || url.pathname.endsWith("/health")) {
      return healthResponse(apiKey);
    }
    return errorResponse("Use POST for TTS or GET ?health=1", 405, "method_not_allowed");
  }

  if (req.method !== "POST") {
    return errorResponse("Method not allowed", 405, "method_not_allowed");
  }

  const user = await resolveUser(req);
  if (!user) {
    return errorResponse("Sign in required. Please sign in again.", 401, "unauthorized");
  }

  if (!apiKey) {
    console.error(JSON.stringify({
      event: "elevenlabs_tts_misconfigured",
      hasKey: false,
    }));
    return errorResponse("Server misconfiguration", 500, "server_misconfigured");
  }

  let body: TtsRequest;
  try {
    body = parseBody(await req.text());
  } catch (e) {
    if (e instanceof ValidationError) {
      return errorResponse(e.message, 400, "invalid_payload");
    }
    return errorResponse("Could not read request body", 400, "invalid_body");
  }

  const { decision: quota, refund } = await reserveTtsQuota(user.id, body.text.length, body.oldDailyLimits);
  if (quota === "free_used") {
    return errorResponse("You've used your free voice plays. Voxa Plus has more every day.", 429, "tts_free_used");
  }
  if (quota === "limited") {
    return errorResponse(
      "You've reached today's voice playback limit. Try again tomorrow.",
      429,
      "tts_daily_limit",
    );
  }
  if (quota === "plan_check_failed") {
    return errorResponse(PLUS_CHECK_FAILED_MESSAGE, 503, "plan_check_failed");
  }
  if (quota === "unavailable") {
    console.error(JSON.stringify({ event: "elevenlabs_tts_quota_unavailable" }));
    return errorResponse("Voice playback is temporarily unavailable.", 503, "usage_quota_error");
  }
  if (quota === "unmigrated") {
    console.warn(JSON.stringify({ event: "elevenlabs_tts_quota_unmigrated" }));
  }

  const voiceId =
    body.voiceId ||
    Deno.env.get("ELEVENLABS_DEFAULT_VOICE_ID")?.trim() ||
    DEFAULT_VOICE_ID;
  const model = Deno.env.get("ELEVENLABS_MODEL")?.trim() || DEFAULT_MODEL;

  console.log(JSON.stringify({
    event: "elevenlabs_tts_request",
    hasKey: true,
    keyPrefix: safeKeyPrefix(apiKey),
    voiceId,
    model,
    scenarioId: body.scenarioId,
    learningPath: body.learningPath,
    dialect: body.dialect ?? null,
    textLength: body.text.length,
  }));

  try {
    const res = await callElevenLabsTts(apiKey, voiceId, model, body.text, body.languageCode);

    if (!res.ok) {
      const providerErr = await readProviderError(res);
      console.error(JSON.stringify({
        event: "elevenlabs_tts_provider_error",
        hasKey: true,
        keyPrefix: safeKeyPrefix(apiKey),
        providerStatus: providerErr.status,
        providerErrorCode: providerErr.providerCode ?? null,
        voiceId,
        model,
      }));
      await refund?.();

      if (providerErr.status === 401 || providerErr.status === 403) {
        return errorResponse(
          "Voice key is not configured correctly.",
          502,
          "tts_provider_auth",
        );
      }

      if (
        providerErr.status === 402 ||
        providerErr.providerCode === "paid_plan_required" ||
        providerErr.providerCode === "payment_required"
      ) {
        return errorResponse(
          "Voice playback needs ElevenLabs credits or a paid plan for this voice.",
          402,
          "tts_provider_quota",
        );
      }

      if (providerErr.status === 429) {
        return errorResponse(
          "Voice playback is temporarily rate-limited. Try again shortly.",
          429,
          "tts_rate_limited",
        );
      }

      return errorResponse(
        "Voice playback is temporarily unavailable.",
        502,
        "tts_provider_error",
      );
    }

    const buffer = await res.arrayBuffer();
    const audioBase64 = bytesToBase64(new Uint8Array(buffer));

    console.log(JSON.stringify({
      event: "elevenlabs_tts_success",
      providerStatus: 200,
      audioBytes: buffer.byteLength,
      voiceId,
      model,
    }));

    return jsonResponse({
      audioBase64,
      contentType: "audio/mpeg",
      characterCount: body.text.length,
      voiceId,
      model,
      truncated: false,
    });
  } catch (e) {
    console.error(JSON.stringify({
      event: "elevenlabs_tts_error",
      hasKey: true,
      keyPrefix: safeKeyPrefix(apiKey),
      errorName: e instanceof Error ? e.name : "unknown",
    }));
    await refund?.();
    return errorResponse("Voice playback failed.", 502, "tts_error");
  }
});
