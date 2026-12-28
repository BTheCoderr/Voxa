import AsyncStorage from '@react-native-async-storage/async-storage';

import type { LaunchLanguage } from '@/constants/scenarios';
import { getStoredLevel, isUserLevel } from '@/lib/preferences/storage';
import type { UserLevel } from '@/lib/realtime/types';

/** Written by the guided onboarding in the first App Store release. Read-only now. */
const LEGACY_PROFILE_KEY = '@voxa/guided-profile/v1';

async function getLegacyLessonLevel(): Promise<UserLevel | null> {
  const raw = await AsyncStorage.getItem(LEGACY_PROFILE_KEY);
  if (!raw) return null;
  try {
    const level = (JSON.parse(raw) as { level?: unknown } | null)?.level;
    return isUserLevel(level) ? level : null;
  } catch {
    return null;
  }
}

/**
 * Level that selects the lesson path. Falls back to `beginner`, not the practice default, because
 * learners from the first release completed beginner lessons without ever saving a level.
 */
export async function getLessonLevel(language: LaunchLanguage): Promise<UserLevel> {
  return (await getStoredLevel(language)) ?? (await getLegacyLessonLevel()) ?? 'beginner';
}
