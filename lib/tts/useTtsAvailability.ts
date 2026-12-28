import { useEffect, useState } from 'react';

import { fetchTtsHealth } from '@/lib/tts/elevenLabsTts';

/** Checks the voice playback service once. False until it reports ready. */
export function useTtsAvailability(accessToken?: string): boolean {
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    if (!accessToken) {
      setAvailable(false);
      return;
    }

    let active = true;
    void fetchTtsHealth(accessToken).then((health) => {
      if (active) setAvailable(Boolean(health?.configured && health.hasKey));
    });
    return () => {
      active = false;
    };
  }, [accessToken]);

  return available;
}
