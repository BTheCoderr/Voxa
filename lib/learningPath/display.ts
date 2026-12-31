import { LANGUAGE_TRACKS } from '@/constants/languages';
import type { LaunchLanguage } from '@/constants/scenarios';
import { trackFor } from '@/lib/languages/available';
import type { ApiLearningPath } from '@/lib/realtime/learningPath';
import { t } from '../i18n/core.ts';

/** Default when user has not completed onboarding language step. */
export const DEFAULT_LAUNCH_LANGUAGE: LaunchLanguage = 'english_business';

export function learningPathLabel(path: ApiLearningPath): string {
  return t(trackFor(path).label);
}

export function launchLanguageLabel(lang: LaunchLanguage): string {
  return t(trackFor(lang).label);
}

export function textPracticeOverline(path: ApiLearningPath): string {
  return `${t('Text Practice')} · ${learningPathLabel(path)}`;
}

/** Saved practices keep their path even while its language is switched off. */
export function parseApiLearningPath(raw?: string | null): ApiLearningPath | null {
  return LANGUAGE_TRACKS.find(({ id }) => id === raw)?.id ?? null;
}
