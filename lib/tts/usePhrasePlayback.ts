import { useCallback, useState } from 'react';

import { trackEvent } from '@/lib/analytics/track';
import type { ApiLearningPath } from '@/lib/realtime/learningPath';
import { fetchTtsAudio, getTtsUserErrorMessage, playBase64Audio } from '@/lib/tts/elevenLabsTts';
import { useTtsAvailability } from '@/lib/tts/useTtsAvailability';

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
  scenarioId: string;
  /** Shows the AI permission screen when needed. Playback stops if the person declines. */
  requestAiConsent: () => Promise<boolean>;
}): PhrasePlayback {
  const { accessToken, learningPath, scenarioId, requestAiConsent } = args;
  const available = useTtsAvailability(accessToken);
  const [busyText, setBusyText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const play = useCallback(
    async (text: string) => {
      if (!text.trim() || busyText !== null) return;
      setError(null);
      setBusyText(text);
      trackEvent('tts_play_tapped', { scenario_id: scenarioId, mode: 'text' });
      try {
        if (!(await requestAiConsent())) return;
        const audio = await fetchTtsAudio({ text, scenarioId, learningPath }, accessToken);
        await playBase64Audio(audio.audioBase64, audio.contentType);
      } catch (e) {
        setError(getTtsUserErrorMessage(e));
      } finally {
        setBusyText(null);
      }
    },
    [accessToken, busyText, learningPath, requestAiConsent, scenarioId],
  );

  return { available, busyText, error, play };
}
