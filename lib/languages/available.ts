import {
  enabledCoachingLanguages,
  enabledDialects,
  getTrack,
  isTrackEnabled,
  LANGUAGE_TRACKS,
  type Dialect,
  type LanguageTrack,
} from '@/constants/languages';
import type { LaunchLanguage } from '@/constants/scenarios';
import { withTesterSwitches } from '@/lib/languages/testers';

/** Expo only fills in settings that are written out in full like this. Everything is off when unset. */
const SWITCHES: Record<string, string | undefined> = {
  FRENCH_ENABLED: process.env.EXPO_PUBLIC_FRENCH_ENABLED,
  FRENCH_DIALECTS: process.env.EXPO_PUBLIC_FRENCH_DIALECTS,
  ARABIC_ENABLED: process.env.EXPO_PUBLIC_ARABIC_ENABLED,
  ARABIC_DIALECTS: process.env.EXPO_PUBLIC_ARABIC_DIALECTS,
  COACHING_LANGUAGES: process.env.EXPO_PUBLIC_COACHING_LANGUAGES,
};
const read = (name: string) => withTesterSwitches(name, SWITCHES[name]);

/** The learning paths this build offers. The server has its own switches and refuses the others. */
export const AVAILABLE_LANGUAGES = LANGUAGE_TRACKS.filter((track) => isTrackEnabled(track, read)).map(
  ({ appId, hint, label }) => ({ id: appId, hint, label }),
);

export const AVAILABLE_COACHING_LANGUAGES = enabledCoachingLanguages(read);

export function isLanguageAvailable(value: unknown): value is LaunchLanguage {
  return AVAILABLE_LANGUAGES.some(({ id }) => id === value);
}

export function trackFor(language: string): LanguageTrack {
  return getTrack(language) ?? LANGUAGE_TRACKS[0]!;
}

export function dialectsFor(language: LaunchLanguage): Dialect[] {
  return enabledDialects(trackFor(language), read);
}
