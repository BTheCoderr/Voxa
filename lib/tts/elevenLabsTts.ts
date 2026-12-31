import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';

import type { DialectId } from '@/constants/languages';
import { AI_CONSENT_NEEDED_MESSAGE, AiConsentRequiredError, assertAiConsent } from '@/lib/ai/consent';
import { env } from '@/lib/env';
import type { ApiLearningPath } from '@/lib/realtime/learningPath';
import { supabase } from '@/lib/supabase/client';
import { resolveVoiceId, textForTts, VOXA_VOICE_TEST_SENTENCE } from '@/lib/tts/voices';
import { t } from '../i18n/core.ts';
import { perf } from '@/lib/perf/perf';

export type TtsResponse = {
  audioBase64: string;
  contentType: string;
};

export type TtsHealthStatus = {
  configured: boolean;
  hasKey: boolean;
  mode: string;
  keyPrefix?: string | null;
  defaultVoiceId?: string;
  defaultModel?: string;
};

type ErrorBody = { error?: string; code?: string; message?: string };

const TTS_DAILY_LIMIT_MESSAGE = "You've reached today's voice playback limit. Try again tomorrow.";
const TTS_FREE_USED_MESSAGE = "You've used your free voice plays. Voxa Plus has more every day.";

/** User-facing TTS error copy — maps thrown errors without exposing keys. */
export function getTtsUserErrorMessage(error: unknown): string {
  if (error instanceof AiConsentRequiredError) return t(AI_CONSENT_NEEDED_MESSAGE);

  const raw = error instanceof Error ? error.message : String(error);

  if (raw.includes('not set up')) {
    return t('Voice playback is not set up yet.');
  }
  if (raw.includes('Voice key is not configured correctly')) {
    return t('Voice key is not configured correctly.');
  }
  if (
    raw.includes('ElevenLabs credits') ||
    raw.includes('paid plan') ||
    raw.includes('tts_provider_quota')
  ) {
    return t('Voice playback needs ElevenLabs credits or a paid plan.');
  }
  if (raw.includes('sign in again')) {
    return t('Please sign in again.');
  }
  if (raw === TTS_FREE_USED_MESSAGE) return t(raw);
  if (raw.includes('voice playback limit')) {
    return t(TTS_DAILY_LIMIT_MESSAGE);
  }
  return t('Could not play voice right now.');
}

function buildAuthHeaders(accessToken: string): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${accessToken}`,
  };
  if (env.supabaseAnonKey) {
    headers.apikey = env.supabaseAnonKey;
  }
  return headers;
}

/** Prefer a fresh Supabase session token (auto-refreshed by supabase-js). */
async function resolveAccessToken(fallbackToken?: string): Promise<string> {
  const { data } = await supabase.auth.getSession();
  const fresh = data.session?.access_token?.trim();
  if (fresh) return fresh;
  return fallbackToken?.trim() ?? '';
}

function throwTtsHttpError(res: Response, json: ErrorBody | undefined, raw: string): never {
  const code = typeof json?.code === 'string' ? json.code : undefined;

  if (code === 'tts_provider_auth') {
    throw new Error('Voice key is not configured correctly.');
  }

  if (code === 'tts_provider_quota') {
    throw new Error('Voice playback needs ElevenLabs credits or a paid plan.');
  }

  if (res.status === 401 || res.status === 403) {
    throw new Error('Please sign in again.');
  }

  if (code === 'tts_free_used') {
    throw new Error(TTS_FREE_USED_MESSAGE);
  }

  if (code === 'tts_daily_limit') {
    throw new Error(TTS_DAILY_LIMIT_MESSAGE);
  }

  if (code === 'tts_provider_error' || code === 'tts_error' || code === 'tts_rate_limited') {
    throw new Error('Could not play voice right now.');
  }

  const serverMsg = typeof json?.error === 'string' ? json.error : undefined;
  if (serverMsg?.includes('Voice key is not configured correctly')) {
    throw new Error('Voice key is not configured correctly.');
  }
  if (serverMsg) {
    throw new Error('Could not play voice right now.');
  }

  const gatewayMsg = typeof json?.message === 'string' ? json.message : undefined;
  if (gatewayMsg && (res.status === 401 || res.status === 403)) {
    throw new Error('Please sign in again.');
  }

  throw new Error('Could not play voice right now.');
}

/** GET elevenlabs-tts?health=1 — safe TTS status (no full keys). */
export async function fetchTtsHealth(authToken?: string): Promise<TtsHealthStatus | null> {
  if (!env.elevenLabsTtsUrl) return null;

  const url = `${env.elevenLabsTtsUrl}${env.elevenLabsTtsUrl.includes('?') ? '&' : '?'}health=1`;
  const headers: Record<string, string> = {};
  if (authToken?.trim()) {
    headers.Authorization = `Bearer ${authToken}`;
  }
  if (env.supabaseAnonKey) {
    headers.apikey = env.supabaseAnonKey;
  }

  try {
    const res = await fetch(url, { method: 'GET', headers });
    if (!res.ok) return null;
    return (await res.json()) as TtsHealthStatus;
  } catch {
    return null;
  }
}

/**
 * Calls the `elevenlabs-tts` Edge Function. Key stays server-side.
 * Sends Authorization + apikey headers required when verify_jwt = true.
 */
export async function fetchTtsAudio(
  input: {
    text: string;
    scenarioId: string;
    learningPath: ApiLearningPath;
    dialect?: DialectId;
    voiceId?: string;
  },
  authToken?: string,
): Promise<TtsResponse> {
  if (!env.elevenLabsTtsUrl) {
    throw new Error('Voice playback is not set up yet.');
  }

  const accessToken = await resolveAccessToken(authToken);
  if (!accessToken) {
    throw new Error('Please sign in again.');
  }

  const failed = (reason: string) => perf.count('network_failure', { service: 'voice', reason });
  await assertAiConsent();
  const res = await fetch(env.elevenLabsTtsUrl, {
    method: 'POST',
    headers: buildAuthHeaders(accessToken),
    body: JSON.stringify({
      text: textForTts(input.text),
      voiceId: input.voiceId ?? resolveVoiceId(input.learningPath),
      scenarioId: input.scenarioId,
      learningPath: input.learningPath,
      dialect: input.dialect,
      // Without it, the server gives the daily limits of versions that can't sell Plus.
      plusReady: true,
    }),
  }).catch((e: unknown) => {
    failed('network');
    throw e;
  });

  const raw = await res.text();
  let json: ErrorBody | undefined;
  try {
    json = raw ? (JSON.parse(raw) as ErrorBody) : undefined;
  } catch {
    json = undefined;
  }

  if (!res.ok) {
    if (res.status >= 500) failed(`http_${res.status}`);
    throwTtsHttpError(res, json, raw);
  }

  const body = json as Record<string, unknown> | undefined;
  const audioBase64 = body?.audioBase64;
  const contentType = body?.contentType;
  if (typeof audioBase64 !== 'string' || !audioBase64) {
    throw new Error('Voice response missing audio.');
  }

  return {
    audioBase64,
    contentType: typeof contentType === 'string' ? contentType : 'audio/mpeg',
  };
}

/** Short fixed sentence for diagnostics / voice test. */
export async function fetchTtsTestAudio(authToken?: string): Promise<TtsResponse> {
  return fetchTtsAudio(
    {
      text: VOXA_VOICE_TEST_SENTENCE,
      scenarioId: 'voice_test',
      learningPath: 'business_english',
    },
    authToken,
  );
}

let activePlayer: AudioPlayer | null = null;

function releasePlayer(player: AudioPlayer): void {
  if (activePlayer === player) activePlayer = null;
  try {
    player.pause();
    player.remove();
  } catch {
    /* ignore */
  }
}

/** Play base64 MP3; stops any prior playback. */
export async function playBase64Audio(
  audioBase64: string,
  contentType = 'audio/mpeg',
  rate = 1,
  onSound?: () => void,
): Promise<void> {
  await stopTtsPlayback();

  await setAudioModeAsync({
    allowsRecording: false,
    playsInSilentMode: true,
    interruptionMode: 'duckOthers',
  });

  const player = createAudioPlayer({ uri: `data:${contentType};base64,${audioBase64}` });
  activePlayer = player;
  player.addListener('playbackStatusUpdate', (status) => {
    if (status.playing || status.didJustFinish) onSound?.();
    if (status.didJustFinish) releasePlayer(player);
  });
  player.shouldCorrectPitch = true;
  player.setPlaybackRate(rate);
  player.play();
}

export async function stopTtsPlayback(): Promise<void> {
  if (activePlayer) releasePlayer(activePlayer);
}
