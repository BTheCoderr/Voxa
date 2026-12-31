import type { DialectId, LanguageCode } from '../../constants/languages';
import type { CoachModeId } from '../../constants/coachModes';
import { interfaceLanguage } from '../i18n/core.ts';

/** How the coach helps. Kept on this phone, and removed with the account. */
export type CoachingPreferences = {
  /** The language for explanations and translations. It doesn't depend on the language being practiced. */
  coachingLanguage: LanguageCode;
  dialects: Partial<Record<'french' | 'arabic', DialectId>>;
  coachMode: CoachModeId | null;
  style: 'formal' | 'casual' | null;
  romanization: boolean;
  vowelMarks: boolean;
  suggestReplies: boolean;
  /** Lets the coach know what earlier practices showed. */
  remember: boolean;
  /** 0.75, 1 or 1.25. */
  playbackRate: number;
  /** Seconds of silence before dictation stops by itself. Null means only when the learner stops it. */
  listenPause: number | null;
};

export const DEFAULT_COACHING: CoachingPreferences = {
  // Someone reading the app in French or Arabic most likely wants explanations in it too.
  coachingLanguage: interfaceLanguage(),
  dialects: {},
  coachMode: null,
  style: null,
  romanization: true,
  vowelMarks: false,
  suggestReplies: false,
  remember: true,
  playbackRate: 1,
  listenPause: 4,
};

export const PLAYBACK_RATES = [0.75, 1, 1.25];
export const LISTEN_PAUSES: (number | null)[] = [2, 4, 8, null];

/** Falls back one setting at a time, so a damaged or older copy never loses the rest. */
export function readCoachingPreferences(raw: string | null): CoachingPreferences {
  let saved: Partial<Record<keyof CoachingPreferences, unknown>> = {};
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (parsed && typeof parsed === 'object') saved = parsed;
  } catch {
    return DEFAULT_COACHING;
  }
  const flag = (key: 'romanization' | 'vowelMarks' | 'suggestReplies' | 'remember') =>
    typeof saved[key] === 'boolean' ? saved[key] : DEFAULT_COACHING[key];
  return {
    coachingLanguage: typeof saved.coachingLanguage === 'string' ? (saved.coachingLanguage as LanguageCode) : DEFAULT_COACHING.coachingLanguage,
    dialects: saved.dialects && typeof saved.dialects === 'object' ? saved.dialects : {},
    coachMode: typeof saved.coachMode === 'string' ? (saved.coachMode as CoachModeId) : null,
    style: saved.style === 'formal' || saved.style === 'casual' ? saved.style : null,
    romanization: flag('romanization'),
    vowelMarks: flag('vowelMarks'),
    suggestReplies: flag('suggestReplies'),
    remember: flag('remember'),
    playbackRate: PLAYBACK_RATES.includes(saved.playbackRate as number) ? (saved.playbackRate as number) : 1,
    listenPause: LISTEN_PAUSES.includes(saved.listenPause as number | null)
      ? (saved.listenPause as number | null)
      : DEFAULT_COACHING.listenPause,
  };
}
