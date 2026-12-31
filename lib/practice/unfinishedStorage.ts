import AsyncStorage from '@react-native-async-storage/async-storage';

import { readUnfinished, unfinishedKey, UNFINISHED_KEY, type UnfinishedPractice } from '@/lib/practice/unfinishedPractice';
import type { ApiLearningPath } from '@/lib/realtime/learningPath';

/** One for each language, so a practice in French is still there after a Spanish one. */
export async function loadUnfinished(userId: string, path: ApiLearningPath): Promise<UnfinishedPractice | null> {
  try {
    const own = readUnfinished(await AsyncStorage.getItem(unfinishedKey(path)), userId);
    if (own) return own;
    // Versions before 1.1.0 kept a single practice for all languages.
    const old = readUnfinished(await AsyncStorage.getItem(UNFINISHED_KEY), userId);
    return old?.learningPath === path ? old : null;
  } catch {
    return null;
  }
}

/** Losing this copy must never interrupt a practice, so failures are only logged. */
export async function saveUnfinished(practice: UnfinishedPractice): Promise<void> {
  try {
    await AsyncStorage.setItem(unfinishedKey(practice.learningPath), JSON.stringify(practice));
  } catch (e) {
    console.warn('saveUnfinished', e);
  }
}

/** Without a language, every unfinished practice goes, for example when signing out. */
export async function clearUnfinished(path?: ApiLearningPath): Promise<void> {
  try {
    const keys = await AsyncStorage.getAllKeys();
    const old = path && (await AsyncStorage.getItem(UNFINISHED_KEY));
    await AsyncStorage.multiRemove(
      keys.filter((key) =>
        path
          ? key === unfinishedKey(path) || (key === UNFINISHED_KEY && Boolean(old?.includes(`"learningPath":"${path}"`)))
          : key.startsWith(UNFINISHED_KEY),
      ),
    );
  } catch (e) {
    console.warn('clearUnfinished', e);
  }
}
