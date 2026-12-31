import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

import { getCoachMode } from '@/constants/coachModes';
import type { DialectId } from '@/constants/languages';
import type { LaunchLanguage } from '@/constants/scenarios';
import { AVAILABLE_COACHING_LANGUAGES, dialectsFor } from '@/lib/languages/available';
import {
  DEFAULT_COACHING,
  readCoachingPreferences,
  type CoachingPreferences,
} from '@/lib/preferences/coachingPreferences';

const KEY = '@voxa/preferences/v1/coaching';

let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

function publish(next: CoachingPreferences) {
  current = next;
  listeners.forEach((listener) => listener());
}

/** Settings from a build with other switches fall back to what this build offers. */
function usable(preferences: CoachingPreferences): CoachingPreferences {
  return {
    ...preferences,
    coachingLanguage: AVAILABLE_COACHING_LANGUAGES.some(({ code }) => code === preferences.coachingLanguage)
      ? preferences.coachingLanguage
      : 'en',
    coachMode: getCoachMode(preferences.coachMode)?.id ?? null,
  };
}

let current = usable(DEFAULT_COACHING);

export function loadCoachingPreferences(): Promise<void> {
  loading ??= AsyncStorage.getItem(KEY)
    .then((raw) => publish(usable(readCoachingPreferences(raw))))
    .catch((e: unknown) => console.warn('loadCoachingPreferences', e));
  return loading;
}

export async function setCoachingPreferences(change: Partial<CoachingPreferences>): Promise<void> {
  await loadCoachingPreferences();
  publish({ ...current, ...change });
  await AsyncStorage.setItem(KEY, JSON.stringify(current));
}

/** After an account is deleted, so the next person starts with the defaults. */
export function forgetCoachingPreferences(): void {
  loading = null;
  publish(usable(DEFAULT_COACHING));
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  void loadCoachingPreferences();
  return () => listeners.delete(listener);
}

export function useCoachingPreferences(): CoachingPreferences {
  return useSyncExternalStore(subscribe, () => current, () => DEFAULT_COACHING);
}

export function getCoachingPreferences(): CoachingPreferences {
  return current;
}

/** The chosen dialect while this build offers it, otherwise the default one. */
export function chosenDialect(preferences: CoachingPreferences, language: LaunchLanguage): DialectId | undefined {
  const available = dialectsFor(language);
  const chosen = language === 'french' || language === 'arabic' ? preferences.dialects[language] : undefined;
  return (available.find(({ id }) => id === chosen) ?? available[0])?.id;
}
