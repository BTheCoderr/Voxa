import type { LaunchLanguage } from '@/constants/scenarios';
import type { LearningPathId } from '@/constants/languages';

export type ApiLearningPath = LearningPathId;

/** The app has always saved Business English under another name than the server and database use. */
export function toApiLearningPath(lang: LaunchLanguage): ApiLearningPath {
  return lang === 'english_business' ? 'business_english' : lang;
}

export function fromApiLearningPath(path: ApiLearningPath): LaunchLanguage {
  return path === 'business_english' ? 'english_business' : path;
}
