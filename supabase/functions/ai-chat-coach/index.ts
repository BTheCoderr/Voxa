/**
 * Voxa — Text AI coach (Groq, with a second Groq model as backup; Gemini optional). Keys are server-side only.
 *
 * Secrets (Supabase Dashboard → Edge Functions → Secrets):
 *   VOXA_AI_PROVIDER  — "groq" (default) | "gemini"
 *   GROQ_BACKUP_MODEL — optional, tried when GROQ_MODEL fails (default in models.ts)
 *   GEMINI_BACKUP_ENABLED — "true" also lets Gemini answer when Groq fails (default off)
 *   GROQ_API_KEY        — primary when provider is groq (default)
 *   GEMINI_API_KEY      — fallback when groq fails; primary when provider is gemini
 *   GROQ_MODEL          — optional (default in models.ts)
 *   GEMINI_MODEL        — optional (default in models.ts)
 *   FREE_PRACTICE_MESSAGE_LIMIT — optional; replies in the one free practice, recap included
 *   PLUS_DAILY_MESSAGE_LIMIT / PLUS_DAILY_SESSION_LIMIT — optional, per UTC day
 *                            Defaults are in limits.ts.
 *   REVENUECAT_SECRET_KEY  — optional; without it nobody can go past the free practice
 *   AI_MAX_INPUT_CHARS     — optional (default 1500)
 *   AI_MAX_OUTPUT_TOKENS   — optional (default 1024)
 *
 * POST requires a signed-in user JWT. The free practice and Plus limits are enforced here.
 */

import { lookupPlus, PLUS_CHECK_FAILED_MESSAGE } from "../_shared/plus.ts";
import { buildCoachSystemPrompt } from "./prompts.ts";
import { callGeminiCoach } from "./providers/gemini.ts";
import { callGroqCoach } from "./providers/groq.ts";
import type { ChatCoachResponse } from "./providers/types.ts";
import { REPLY_HELP_TOKENS, wantsReplyHelp } from "./replyHelp.ts";
import {
  diagnosticsFlags,
  normalizeProviderSecret,
  normalizeProviderSecretOrThrow,
  providerSecretHealth,
} from "./envNormalize.ts";
import {
  FREE_PRACTICE,
  FREE_USAGE_DATE,
  isFreePracticeOver,
  isPlusDayOver,
  LIMIT_MESSAGES,
  PLUS_DAILY,
} from "./limits.ts";
import { type Attempt, planAttempts, type Provider } from "./models.ts";
import { capacityMessage, classifyProviderFailure, shouldFallbackToSecondary } from "./providerErrors.ts";
import {
  countUserMessages,
  envInt,
  getUsage,
  incrementMessages,
  incrementSessions,
  isNewSessionStart,
  resolveUser,
  utcToday,
} from "./usage.ts";

const LEARNING_PATHS = new Set(["business_english", "spanish", "mandarin"]);
const USER_LEVELS = new Set(["beginner", "intermediate", "advanced"]);
/** Per model. The app waits 60s, so up to three models have to fit inside that. */
const COACH_TIMEOUT_MS = 18_000;
const DEFAULT_AI_MAX_INPUT_CHARS = 1500;
const DEFAULT_AI_MAX_OUTPUT_TOKENS = 1024;
const MAX_SESSION_GOAL_CHARS = 400;

type LearningPath = "business_english" | "spanish" | "mandarin";
type UserLevel = "beginner" | "intermediate" | "advanced";
type CoachMode = "practice" | "review";

type ChatMessage = { role: "user" | "assistant"; content: string };

type CoachRequest = {
  scenarioId: string;
  learningPath: LearningPath;
  userLevel: UserLevel;
  mode: CoachMode;
  sessionGoal?: string;
  /** Asks for an English translation with each reply. Sent by app versions that can show it. */
  includeEnglish?: boolean;
  messages: ChatMessage[];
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

function parseBody(raw: string, maxInputChars: number): CoachRequest {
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
  const scenarioId = o.scenarioId;
  const learningPath = o.learningPath;
  const userLevel = o.userLevel;
  const mode = o.mode;
  const sessionGoal = o.sessionGoal;
  const messages = o.messages;

  if (typeof scenarioId !== "string" || !scenarioId.trim()) {
    throw new ValidationError("`scenarioId` must be a non-empty string");
  }
  if (typeof learningPath !== "string" || !LEARNING_PATHS.has(learningPath)) {
    throw new ValidationError(
      "`learningPath` must be one of: business_english | spanish | mandarin",
    );
  }
  if (typeof userLevel !== "string" || !USER_LEVELS.has(userLevel)) {
    throw new ValidationError(
      "`userLevel` must be one of: beginner | intermediate | advanced",
    );
  }
  if (mode !== undefined && mode !== "practice" && mode !== "review") {
    throw new ValidationError("`mode` must be practice or review");
  }
  if (
    sessionGoal !== undefined &&
    (typeof sessionGoal !== "string" || sessionGoal.trim().length > MAX_SESSION_GOAL_CHARS)
  ) {
    throw new ValidationError(`sessionGoal must be a string up to ${MAX_SESSION_GOAL_CHARS} characters`);
  }
  if (!Array.isArray(messages) || messages.length === 0) {
    throw new ValidationError("`messages` must be a non-empty array");
  }

  const normalized: ChatMessage[] = [];
  for (const m of messages) {
    if (!m || typeof m !== "object" || Array.isArray(m)) {
      throw new ValidationError("Each message must be an object");
    }
    const msg = m as Record<string, unknown>;
    if (msg.role !== "user" && msg.role !== "assistant") {
      throw new ValidationError("Message `role` must be user or assistant");
    }
    if (typeof msg.content !== "string" || !msg.content.trim()) {
      throw new ValidationError("Message `content` must be a non-empty string");
    }
    if (msg.content.length > maxInputChars) {
      throw new ValidationError(`Message exceeds ${maxInputChars} characters`);
    }
    normalized.push({ role: msg.role, content: msg.content.trim() });
  }

  return {
    scenarioId: scenarioId.trim(),
    learningPath: learningPath as LearningPath,
    userLevel: userLevel as UserLevel,
    mode: (mode === "review" ? "review" : "practice") as CoachMode,
    ...(typeof sessionGoal === "string" && sessionGoal.trim()
      ? { sessionGoal: sessionGoal.trim() }
      : {}),
    includeEnglish: o.includeEnglish === true,
    messages: normalized,
  };
}

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        controller.signal.addEventListener("abort", () => {
          reject(new Error(`Provider timeout after ${ms}ms`));
        });
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

async function callProvider(
  { provider: name, model }: Attempt,
  body: CoachRequest,
  systemPrompt: string,
  maxOutputTokens: number,
): Promise<ChatCoachResponse> {
  const params = { ...body, systemPrompt, maxOutputTokens };

  if (name === "groq") {
    const rawGroq = Deno.env.get("GROQ_API_KEY");
    const normalizedGroq = normalizeProviderSecret(rawGroq, "GROQ_API_KEY");
    if (normalizedGroq.ok && normalizedGroq.diagnostics) {
      const d = normalizedGroq.diagnostics;
      if (d.hadUtf8Bom || d.hadWrappingQuotes || d.hadLeadingOrTrailingWhitespace) {
        console.warn(JSON.stringify({
          event: "ai_coach_groq_key_normalized",
          hadUtf8Bom: d.hadUtf8Bom,
          hadWrappingQuotes: d.hadWrappingQuotes,
          hadLeadingOrTrailingWhitespace: d.hadLeadingOrTrailingWhitespace,
          lengthAfterNormalize: d.lengthAfterNormalize,
        }));
      }
    }
    const key = normalizeProviderSecretOrThrow(rawGroq, "GROQ_API_KEY");
    return callGroqCoach(params, key, model);
  }

  const rawGemini = Deno.env.get("GEMINI_API_KEY");
  const normalizedGemini = normalizeProviderSecret(rawGemini, "GEMINI_API_KEY");
  if (normalizedGemini.ok && normalizedGemini.diagnostics) {
    const d = normalizedGemini.diagnostics;
    if (d.hadUtf8Bom || d.hadWrappingQuotes || d.hadLeadingOrTrailingWhitespace) {
      console.warn(JSON.stringify({
        event: "ai_coach_gemini_key_normalized",
        hadUtf8Bom: d.hadUtf8Bom,
        hadWrappingQuotes: d.hadWrappingQuotes,
        hadLeadingOrTrailingWhitespace: d.hadLeadingOrTrailingWhitespace,
        lengthAfterNormalize: d.lengthAfterNormalize,
      }));
    }
  }
  const key = normalizeProviderSecretOrThrow(rawGemini, "GEMINI_API_KEY");
  return callGeminiCoach(params, key, model);
}

async function runCoachWithFallback(
  body: CoachRequest,
  systemPrompt: string,
  maxOutputTokens: number,
): Promise<{ result: ChatCoachResponse; providerUsed: Provider; usedFallback: boolean }> {
  const attempts = planAttempts((name) => Deno.env.get(name));
  if (attempts.length === 0) throw new Error("Server misconfiguration: no AI provider keys set");

  let lastError: unknown;
  for (const [index, attempt] of attempts.entries()) {
    try {
      const result = await withTimeout(
        callProvider(attempt, body, systemPrompt, maxOutputTokens),
        COACH_TIMEOUT_MS,
      );
      return { result, providerUsed: attempt.provider, usedFallback: index > 0 };
    } catch (e) {
      console.warn(JSON.stringify({
        event: "ai_coach_model_failed",
        ...attempt,
        failureClass: classifyProviderFailure(e),
      }));
      // A limit is the most useful reason to report, so a later failure does not replace it.
      if (!capacityMessage(lastError)) lastError = e;
      if (!shouldFallbackToSecondary(e)) break;
    }
  }
  throw lastError;
}

function healthResponse(): Response {
  const groq = providerSecretHealth(Deno.env.get("GROQ_API_KEY"));
  const gemini = providerSecretHealth(Deno.env.get("GEMINI_API_KEY"));
  const usable = planAttempts((name) => Deno.env.get(name))
    .filter((a) => (a.provider === "groq" ? groq : gemini) === "ok");

  return jsonResponse({
    ok: usable.length > 0,
    primaryProvider: usable[0]?.provider ?? "none",
    fallbackProvider: usable[1]?.provider ?? "none",
    fallbackAvailable: usable.length > 1,
    models: usable.map((a) => a.model),
    providers: { groq, gemini },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method === "GET") {
    const url = new URL(req.url);
    if (url.searchParams.get("health") === "1" || url.pathname.endsWith("/health")) {
      return healthResponse();
    }
    return errorResponse("Use POST for chat or GET ?health=1 for status", 405, "method_not_allowed");
  }

  if (req.method !== "POST") {
    return errorResponse("Method not allowed", 405, "method_not_allowed");
  }

  const user = await resolveUser(req);
  if (!user) {
    return errorResponse("Sign in required to practice.", 401, "unauthorized");
  }

  const { id: userId } = user;
  const maxInputChars = envInt("AI_MAX_INPUT_CHARS", DEFAULT_AI_MAX_INPUT_CHARS);
  const maxOutputTokens = envInt("AI_MAX_OUTPUT_TOKENS", DEFAULT_AI_MAX_OUTPUT_TOKENS);

  let body: CoachRequest;
  try {
    body = parseBody(await req.text(), maxInputChars);
  } catch (e) {
    if (e instanceof ValidationError) {
      return errorResponse(e.message, 400, "invalid_payload");
    }
    return errorResponse("Could not read request body", 400, "invalid_body");
  }

  const quotaError = () =>
    errorResponse("The AI coach is temporarily unavailable. Try again in a moment.", 503, "usage_quota_error");

  const turn = {
    mode: body.mode,
    startsNewSession: body.mode === "practice" && isNewSessionStart(body.messages),
  };
  let usageDate = FREE_USAGE_DATE;
  let usage = await getUsage(userId, usageDate);
  if (!usage) return quotaError();

  if (isFreePracticeOver(usage, turn, envInt("FREE_PRACTICE_MESSAGE_LIMIT", FREE_PRACTICE.messages))) {
    const plus = await lookupPlus(userId, Deno.env.get("REVENUECAT_SECRET_KEY"));
    if (plus === "unknown") return errorResponse(PLUS_CHECK_FAILED_MESSAGE, 503, "plan_check_failed");
    let limitMessage = turn.startsNewSession ? LIMIT_MESSAGES.freeUsed : LIMIT_MESSAGES.freeEnding;
    let limited = plus === "inactive";

    if (plus === "active") {
      usageDate = utcToday();
      usage = await getUsage(userId, usageDate);
      if (!usage) return quotaError();
      limitMessage = LIMIT_MESSAGES.plus;
      limited = isPlusDayOver(usage, turn, {
        messages: envInt("PLUS_DAILY_MESSAGE_LIMIT", PLUS_DAILY.messages),
        sessions: envInt("PLUS_DAILY_SESSION_LIMIT", PLUS_DAILY.sessions),
      });
    }

    if (limited) {
      console.log(JSON.stringify({ event: "ai_coach_limit", userId, plus, ...usage, scenarioId: body.scenarioId }));
      // Released apps show the message only for this code, so it covers the free practice too.
      return errorResponse(limitMessage, 429, "ai_daily_limit");
    }
  }
  const onFreePractice = usageDate === FREE_USAGE_DATE;

  const lastUserMessage = [...body.messages].reverse().find((m) => m.role === "user");
  console.log(JSON.stringify({
    event: "ai_coach_request",
    userId,
    scenarioId: body.scenarioId,
    learningPath: body.learningPath,
    mode: body.mode,
    onFreePractice,
    messageCount: usage.messages,
    userMessagesInPayload: body.messages.filter((m) => m.role === "user").length,
    inputChars: lastUserMessage?.content.length ?? 0,
    hasSessionGoal: Boolean(body.sessionGoal),
    sessionGoalChars: body.sessionGoal?.length ?? 0,
  }));

  const replyHelp = wantsReplyHelp(body);
  const systemPrompt = buildCoachSystemPrompt(
    body.scenarioId,
    body.learningPath,
    body.userLevel,
    body.mode,
    body.sessionGoal,
    replyHelp,
  );

  try {
    const { result, providerUsed, usedFallback } = await runCoachWithFallback(
      body,
      systemPrompt,
      maxOutputTokens + (replyHelp ? REPLY_HELP_TOKENS : 0),
    );
    await incrementMessages(userId, usageDate);
    const finishedFreePractice = body.mode === "review" && countUserMessages(body.messages) >= FREE_PRACTICE.minLines;
    if (onFreePractice ? finishedFreePractice : turn.startsNewSession) await incrementSessions(userId, usageDate);
    console.log(JSON.stringify({
      event: "ai_coach_success",
      userId,
      scenarioId: body.scenarioId,
      mode: body.mode,
      providerUsed,
      usedFallback,
      messageCountAfter: usage.messages + 1,
      replyLength: result.reply.length,
      replyHelp: replyHelp ? Boolean(result.replyEnglish) : null,
    }));
    return jsonResponse({
      ...result,
      _meta: { providerUsed, usedFallback },
    });
  } catch (e) {
    console.error(JSON.stringify({
      event: "ai_coach_provider_error",
      userId,
      scenarioId: body.scenarioId,
      failureClass: classifyProviderFailure(e),
      groqKeyFlags: diagnosticsFlags(Deno.env.get("GROQ_API_KEY")),
      geminiKeyFlags: diagnosticsFlags(Deno.env.get("GEMINI_API_KEY")),
      message: e instanceof Error ? e.message : String(e),
    }));
    const atCapacity = capacityMessage(e);
    if (atCapacity) return errorResponse(atCapacity, 429, "ai_capacity");
    return errorResponse(
      "The AI coach is temporarily unavailable. Try again in a moment.",
      502,
      "provider_error",
    );
  }
});
