import {
  coachRetryDelayMs,
  shouldRetryCoachRequest,
  waitForCoachRetry,
} from '@/lib/ai/chatCoachRetry';
import { env } from '@/lib/env';
import { latin1HeaderValue } from '@/lib/http/latin1Headers';
import { isCoachSkillTag } from '@/lib/progress/coachSkills';
import type {
  ChatCoachMessage,
  ChatCoachRequest,
  ChatCoachResponse,
  SessionCoachReview,
} from '@/lib/ai/providers/types';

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
    Authorization: `Bearer ${latin1HeaderValue(authToken, 'session token')}`,
  };

  if (env.supabaseAnonKey) {
    headers.apikey = latin1HeaderValue(env.supabaseAnonKey, 'Supabase anon key');
  }

  const maxAttempts = 2;
  let lastFailure: { status: number; code?: string; message: string } | null = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const res = await fetch(env.aiChatCoachUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(input),
    });

    const raw = await res.text();
    let json: Record<string, unknown> | undefined;
    try {
      json = raw ? (JSON.parse(raw) as Record<string, unknown>) : undefined;
    } catch {
      json = undefined;
    }

    if (!res.ok) {
      const err = json as ErrorBody | undefined;
      const code = typeof err?.code === 'string' ? err.code : undefined;
      const serverMessage = typeof err?.error === 'string' ? err.error : undefined;

      if (shouldRetryCoachRequest(res.status, code) && attempt < maxAttempts) {
        await waitForCoachRetry(coachRetryDelayMs(attempt));
        continue;
      }

      if (res.status === 401 || res.status === 403) {
        throw new Error('Please sign in again.');
      }
      if (code === 'invalid_payload' || code === 'invalid_body') {
        throw new Error('Could not send your message. Try again.');
      }
      if (code === 'usage_quota_error') {
        throw new Error('The AI coach is temporarily unavailable. Try again in a moment.');
      }
      if (res.status === 429) {
        if (code === 'ai_daily_limit' && serverMessage) {
          throw new Error(serverMessage);
        }
        throw new Error('The AI coach is busy. Wait a few seconds and try again.');
      }
      if (code === 'provider_error' || res.status === 502 || res.status === 503 || res.status === 504) {
        const base = 'The AI coach is temporarily unavailable.';
        throw new Error(
          attempt > 1
            ? `${base} Tap Send to try again.`
            : `${base} Try again in a moment.`,
        );
      }

      lastFailure = {
        status: res.status,
        code,
        message: serverMessage ?? 'request_failed',
      };
      throw new Error('Could not reach the AI coach. Check your connection and try again.');
    }

    if (!json) {
      if (attempt < maxAttempts) {
        await waitForCoachRetry(coachRetryDelayMs(attempt));
        continue;
      }
      throw new Error('Empty response from ai-chat-coach function.');
    }

    lastFailure = null;
    return parseChatCoachSuccess(json);
  }

  throw new Error(
    lastFailure
      ? 'Could not reach the AI coach. Check your connection and try again.'
      : 'The AI coach is temporarily unavailable. Tap Send to try again.',
  );
}

function parseChatCoachSuccess(json: Record<string, unknown>): ChatCoachResponse {

  const reply = json.reply;
  const encouragement = json.encouragement;
  const corrections = json.corrections;
  const reviewRaw =
    json.review && typeof json.review === 'object' && !Array.isArray(json.review)
      ? (json.review as Record<string, unknown>)
      : null;

  if (typeof reply !== 'string' || !reply) {
    throw new Error('Response missing `reply`.');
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
  const trimmedMessages = input.messages
    .filter((message) => message.content.trim())
    .slice(-16)
    .map((message) => ({
      ...message,
      content: message.content.trim().slice(0, 1400),
    }));

  const result = await fetchChatCoachReply(
    {
      ...input,
      mode: 'review',
      messages: trimmedMessages,
    },
    authToken,
  );

  if (!result.review) {
    throw new Error('Coach review was not available for this session.');
  }

  return { ...result, review: result.review };
}
