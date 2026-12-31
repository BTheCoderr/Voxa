import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { DEFAULT_LAUNCH_LANGUAGE } from '@/lib/learningPath/display';
import { getPreferredLanguage } from '@/lib/preferences/storage';
import { toApiLearningPath, type ApiLearningPath } from '@/lib/realtime/learningPath';

/** The language being learned right now, read again whenever the screen comes back. */
export function usePracticePath(): ApiLearningPath {
  const [path, setPath] = useState<ApiLearningPath>(toApiLearningPath(DEFAULT_LAUNCH_LANGUAGE));
  useFocusEffect(
    useCallback(() => {
      void getPreferredLanguage().then((stored) => setPath(toApiLearningPath(stored ?? DEFAULT_LAUNCH_LANGUAGE)));
    }, []),
  );
  return path;
}
