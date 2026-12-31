import { COACHING_LANGUAGES } from '@/constants/languages';
import { AiConsentRequiredError, assertAiConsent } from '@/lib/ai/consent';
import { COACH_GOAL_CHARS, trimCoachMessages } from '@/lib/ai/coachPayload';
import { env } from '@/lib/env';
import { isCoachSkillTag } from '@/lib/progress/coachSkills';
import type {
  ChatCoachMessage,
  ChatCoachRequest,
  ChatCoachResponse,
  PhraseBreakdown,
  SessionCoachReview,
} from '@/lib/ai/providers/types';
import { t } from '../i18n/core.ts';
import { perf, startTimer } from '@/lib/perf/perf';

/** Longer than the server needs to try both AI providers. */
const REQUEST_TIMEOUT_MS = 60_000;

/** `reason` is safe for analytics: it never holds what the person wrote. */
export class CoachRequestError extends Error {
  readonly reason: string;

  constructor(message: string, reason: string) {
    super(message);
    this.name = 'CoachRequestError';
    this.reason = reason;
  }
}

/** Older servers don't know `explain`. They answer the phrase instead, so there is no breakdown to show. */
function readBreakdown(value: unknown, translation: string): PhraseBreakdown | undefined {
  const raw = value as { parts?: unknown; grammar?: unknown } | null | undefined;
  if (!raw || !Array.isArray(raw.parts)) return undefined;
  const parts = (raw.parts as Partial<PhraseBreakdown['parts'][number]>[]).flatMap((part) =>
    typeof part?.text === 'string' && typeof part.meaning === 'string'
      ? [{ text: part.text, meaning: part.meaning, romanized: part.romanized }]
      : [],
  );
  return parts.length
    ? { translation, parts, grammar: typeof raw.grammar === 'string' ? raw.grammar : '' }
    : undefined;
}

/** A daily limit or an expired login isn't a fault in the connection or the service. */
function isServiceFailure(reason: string): boolean {
  return /^(timeout|network|provider_error|ai_capacity|empty_response|invalid_response|http_5\d\d)$/.test(reason);
}

type ErrorBody = { error?: string; code?: string };

/**
 * Calls the `ai-chat-coach` Edge Function (Gemini/Groq keys stay server-side).
 */
export async function fetchChatCoachReply(
  input: ChatCoachRequest,
  authToken: string,
): Promise<ChatCoachResponse> {
  const timer = startTimer('ai_reply', { kind: input.mode ?? 'practice', learning_path: input.learningPath });
  try {
    const result = await requestReply(input, authToken);
    timer.end(true, { used_fallback: result.usedFallback });
    return result;
  } catch (e) {
    if (e instanceof AiConsentRequiredError) throw e;
    const reason = e instanceof CoachRequestError ? e.reason : 'unknown';
    timer.end(false, {}, reason);
    if (isServiceFailure(reason)) perf.count('network_failure', { service: 'coach', reason });
    throw e;
  }
}

async function requestReply(input: ChatCoachRequest, authToken: string): Promise<ChatCoachResponse> {
  if (!env.aiChatCoachUrl) {
    throw new Error(
      t('Missing EXPO_PUBLIC_AI_CHAT_COACH_URL. Deploy ai-chat-coach and set the function URL.'),
    );
  }

  if (!authToken?.trim()) {
    throw new Error(t('Sign in is required to use the AI coach.'));
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${authToken}`,
  };

  if (env.supabaseAnonKey) {
    headers.apikey = env.supabaseAnonKey;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  let res: Response;
  let raw: string;
  try {
    await assertAiConsent();
    res = await fetch(env.aiChatCoachUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        ...input,
        // Without it, the server gives the daily limits of versions that can't sell Plus.
        plusReady: true,
        sessionGoal: input.sessionGoal?.trim().slice(0, COACH_GOAL_CHARS) || undefined,
        messages: trimCoachMessages(input.messages),
      }),
      signal: controller.signal,
    });
    raw = await res.text();
  } catch (e) {
    if (e instanceof AiConsentRequiredError) throw e;
    if (controller.signal.aborted) {
      throw new CoachRequestError(t('The AI coach took too long to answer. Try again.'), 'timeout');
    }
    throw new CoachRequestError(
      t('Could not reach the AI coach. Check your connection and try again.'),
      'network',
    );
  } finally {
    clearTimeout(timer);
  }

  let json: Record<string, unknown> | undefined;
  try {
    json = raw ? (JSON.parse(raw) as Record<string, unknown>) : undefined;
  } catch {
    json = undefined;
  }

  if (!res.ok) {
    const err = json as ErrorBody | undefined;
    const code = typeof err?.code === 'string' ? err.code : undefined;

    const reason = code ?? `http_${res.status}`;

    if (res.status === 401 || res.status === 403) {
      throw new CoachRequestError(t('Please sign in again.'), reason);
    }
    if (code === 'language_unavailable' && typeof err?.error === 'string') {
      throw new CoachRequestError(t(err.error), reason);
    }
    // Servers from before 1.1.0 refuse `explain`. Trying again wouldn't help.
    if (code === 'invalid_payload' && input.mode === 'explain') {
      throw new CoachRequestError(t('Voxa can’t break this line down right now.'), 'no_breakdown');
    }
    if (code === 'invalid_payload' || code === 'invalid_body') {
      throw new CoachRequestError(t('Could not send your message. Try again.'), reason);
    }
    if (code === 'provider_error' || res.status === 502 || res.status === 503 || res.status === 504) {
      throw new CoachRequestError(t('The AI coach is temporarily unavailable. Try again in a moment.'), reason);
    }
    if (res.status === 429) {
      if ((code === 'ai_daily_limit' || code === 'ai_capacity') && typeof err?.error === 'string') {
        throw new CoachRequestError(t(err.error), reason);
      }
      throw new CoachRequestError(t('The AI coach is busy. Wait a few seconds and try again.'), reason);
    }

    throw new CoachRequestError(t('Could not reach the AI coach. Check your connection and try again.'), reason);
  }

  if (!json) {
    throw new CoachRequestError(t('Empty response from ai-chat-coach function.'), 'empty_response');
  }

  const reply = json.reply;
  const encouragement = json.encouragement;
  const corrections = json.corrections;
  const reviewRaw =
    json.review && typeof json.review === 'object' && !Array.isArray(json.review)
      ? (json.review as Record<string, unknown>)
      : null;

  if (typeof reply !== 'string' || !reply) {
    throw new CoachRequestError(t('Response missing `reply`.'), 'invalid_response');
  }

  const parsedCorrections = Array.isArray(corrections)
    ? corrections
        .filter((c): c is Record<string, unknown> => c && typeof c === 'object')
        .map((c) => ({
          original: typeof c.original === 'string' ? c.original : '',
          improved: typeof c.improved === 'string' ? c.improved : '',
          explanation: typeof c.explanation === 'string' ? c.explanation : '',
          ...(typeof c.meaning === 'string' && c.meaning ? { meaning: c.meaning } : {}),
        }))
        .filter((c) => c.original || c.improved)
    : [];

  const review =
    reviewRaw &&
    typeof reviewRaw.headline === 'string' &&
    typeof reviewRaw.strength === 'string' &&
    isCoachSkillTag(reviewRaw.strengthTag) &&
    typeof reviewRaw.focus === 'string' &&
    isCoachSkillTag(reviewRaw.focusTag) &&
    typeof reviewRaw.nextMission === 'string' &&
    typeof reviewRaw.suggestedScenarioId === 'string'
      ? {
          headline: reviewRaw.headline.trim(),
          strength: reviewRaw.strength.trim(),
          strengthTag: reviewRaw.strengthTag,
          focus: reviewRaw.focus.trim(),
          focusTag: reviewRaw.focusTag,
          nextMission: reviewRaw.nextMission.trim(),
          suggestedScenarioId: reviewRaw.suggestedScenarioId.trim(),
        }
      : undefined;

  return {
    reply,
    corrections: parsedCorrections,
    encouragement: typeof encouragement === 'string' ? encouragement : '',
    replyTranslation: typeof json.replyTranslation === 'string' ? json.replyTranslation : undefined,
    replyRomanized: typeof json.replyRomanized === 'string' ? json.replyRomanized : undefined,
    suggestedReplies: Array.isArray(json.suggestedReplies)
      ? json.suggestedReplies.filter((line): line is string => typeof line === 'string')
      : undefined,
    breakdown: readBreakdown(json.breakdown, reply),
    coachingLanguage: COACHING_LANGUAGES.find(
      ({ code }) => code === (json._meta as Record<string, unknown> | undefined)?.coachingLanguage,
    )?.code,
    ...(review ? { review } : {}),
    providerUsed:
      typeof json._meta === 'object' &&
      json._meta &&
      typeof (json._meta as Record<string, unknown>).providerUsed === 'string'
        ? ((json._meta as Record<string, unknown>).providerUsed as string)
        : undefined,
    usedFallback:
      typeof json._meta === 'object' &&
      json._meta &&
      typeof (json._meta as Record<string, unknown>).usedFallback === 'boolean'
        ? ((json._meta as Record<string, unknown>).usedFallback as boolean)
        : undefined,
  };
}


export async function fetchSessionCoachReview(
  input: Omit<ChatCoachRequest, 'mode' | 'messages'> & { messages: ChatCoachMessage[] },
  authToken: string,
): Promise<ChatCoachResponse & { review: SessionCoachReview }> {
  const result = await fetchChatCoachReply(
    {
      ...input,
      mode: 'review',
    },
    authToken,
  );

  if (!result.review) {
    throw new Error(t('Coach review was not available for this session.'));
  }

  return { ...result, review: result.review };
}

/** Counts as one coach reply, like any other answer from the AI. */
export async function fetchPhraseBreakdown(
  input: Omit<ChatCoachRequest, 'mode' | 'messages'>,
  phrase: string,
  authToken: string,
): Promise<PhraseBreakdown> {
  const { breakdown } = await fetchChatCoachReply(
    { ...input, mode: 'explain', messages: [{ role: 'user', content: phrase }] },
    authToken,
  );
  if (!breakdown) throw new CoachRequestError(t('Voxa can’t break this line down right now.'), 'no_breakdown');
  return breakdown;
}
