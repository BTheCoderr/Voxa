import { AiConsentRequiredError, assertAiConsent } from '@/lib/ai/consent';
import { COACH_GOAL_CHARS, trimCoachMessages } from '@/lib/ai/coachPayload';
import { env } from '@/lib/env';
import { isCoachSkillTag } from '@/lib/progress/coachSkills';
import type {
  ChatCoachMessage,
  ChatCoachRequest,
  ChatCoachResponse,
  SessionCoachReview,
} from '@/lib/ai/providers/types';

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

type ErrorBody = { error?: string; code?: string };

/**
 * Calls the `ai-chat-coach` Edge Function (Gemini/Groq keys stay server-side).
 */
export async function fetchChatCoachReply(
  input: ChatCoachRequest,
  authToken: string,
): Promise<ChatCoachResponse> {
  if (!env.aiChatCoachUrl) {
    throw new Error(
      'Missing EXPO_PUBLIC_AI_CHAT_COACH_URL. Deploy ai-chat-coach and set the function URL.',
    );
  }

  if (!authToken?.trim()) {
    throw new Error('Sign in is required to use the AI coach.');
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
        sessionGoal: input.sessionGoal?.trim().slice(0, COACH_GOAL_CHARS) || undefined,
        messages: trimCoachMessages(input.messages),
      }),
      signal: controller.signal,
    });
    raw = await res.text();
  } catch (e) {
    if (e instanceof AiConsentRequiredError) throw e;
    if (controller.signal.aborted) {
      throw new CoachRequestError('The AI coach took too long to answer. Try again.', 'timeout');
    }
    throw new CoachRequestError(
      'Could not reach the AI coach. Check your connection and try again.',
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
      throw new CoachRequestError('Please sign in again.', reason);
    }
    if (code === 'invalid_payload' || code === 'invalid_body') {
      throw new CoachRequestError('Could not send your message. Try again.', reason);
    }
    if (code === 'provider_error' || res.status === 502 || res.status === 503 || res.status === 504) {
      throw new CoachRequestError('The AI coach is temporarily unavailable. Try again in a moment.', reason);
    }
    if (res.status === 429) {
      if ((code === 'ai_daily_limit' || code === 'ai_capacity') && typeof err?.error === 'string') {
        throw new CoachRequestError(err.error, reason);
      }
      throw new CoachRequestError('The AI coach is busy. Wait a few seconds and try again.', reason);
    }

    throw new CoachRequestError('Could not reach the AI coach. Check your connection and try again.', reason);
  }

  if (!json) {
    throw new CoachRequestError('Empty response from ai-chat-coach function.', 'empty_response');
  }

  const reply = json.reply;
  const encouragement = json.encouragement;
  const corrections = json.corrections;
  const reviewRaw =
    json.review && typeof json.review === 'object' && !Array.isArray(json.review)
      ? (json.review as Record<string, unknown>)
      : null;

  if (typeof reply !== 'string' || !reply) {
    throw new CoachRequestError('Response missing `reply`.', 'invalid_response');
  }

  const parsedCorrections = Array.isArray(corrections)
    ? corrections
        .filter((c): c is Record<string, unknown> => c && typeof c === 'object')
        .map((c) => ({
          original: typeof c.original === 'string' ? c.original : '',
          improved: typeof c.improved === 'string' ? c.improved : '',
          explanation: typeof c.explanation === 'string' ? c.explanation : '',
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
    replyEnglish: typeof json.replyEnglish === 'string' ? json.replyEnglish : undefined,
    replyPinyin: typeof json.replyPinyin === 'string' ? json.replyPinyin : undefined,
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
    throw new Error('Coach review was not available for this session.');
  }

  return { ...result, review: result.review };
}
