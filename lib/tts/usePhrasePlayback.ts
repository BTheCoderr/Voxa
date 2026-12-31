import { useCallback, useState } from 'react';

import type { DialectId } from '@/constants/languages';
import { trackEvent } from '@/lib/analytics/track';
import { getCoachingPreferences } from '@/lib/preferences/coaching';
import type { ApiLearningPath } from '@/lib/realtime/learningPath';
import { fetchTtsAudio, getTtsUserErrorMessage, playBase64Audio, type TtsResponse } from '@/lib/tts/elevenLabsTts';
import { useTtsAvailability } from '@/lib/tts/useTtsAvailability';
import { startTimer, type Timer } from '@/lib/perf/perf';

/** Hearing a line again uses the audio that was already fetched, so it doesn't count as another play. */
const cached = new Map<string, TtsResponse>();
const KEEP_AUDIO = 24;

function keep(key: string, audio: TtsResponse) {
  cached.delete(key);
  cached.set(key, audio);
  const oldest = cached.keys().next().value;
  if (cached.size > KEEP_AUDIO && oldest !== undefined) cached.delete(oldest);
}

export type PhrasePlayback = {
  /** False until the voice service reports ready, so replay controls can stay hidden. */
  available: boolean;
  busyText: string | null;
  error: string | null;
  play: (text: string) => Promise<void>;
};

export function usePhrasePlayback(args: {
  accessToken?: string;
  learningPath: ApiLearningPath;
  dialect?: DialectId;
  scenarioId: string;
  /** Shows the AI permission screen when needed. Playback stops if the person declines. */
  requestAiConsent: () => Promise<boolean>;
}): PhrasePlayback {
  const { accessToken, dialect, learningPath, scenarioId, requestAiConsent } = args;
  const available = useTtsAvailability(accessToken);
  const [busyText, setBusyText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const play = useCallback(
    async (text: string) => {
      if (!text.trim() || busyText !== null) return;
      setError(null);
      setBusyText(text);
      trackEvent('tts_play_tapped', { scenario_id: scenarioId, mode: 'text' });
      let timer: Timer | undefined;
      try {
        if (!(await requestAiConsent())) return;
        const key = `${learningPath}:${dialect ?? ''}:${text}`;
        const wait = startTimer('voice_playback', { cached: cached.has(key), learning_path: learningPath });
        timer = wait;
        const audio = cached.get(key) ?? (await fetchTtsAudio({ text, scenarioId, learningPath, dialect }, accessToken));
        keep(key, audio);
        await playBase64Audio(audio.audioBase64, audio.contentType, getCoachingPreferences().playbackRate, () => wait.end(true));
      } catch (e) {
        timer?.end(false);
        setError(getTtsUserErrorMessage(e));
      } finally {
        setBusyText(null);
      }
    },
    [accessToken, busyText, dialect, learningPath, requestAiConsent, scenarioId],
  );

  return { available, busyText, error, play };
}
