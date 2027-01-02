import { BUSINESS_ENGLISH_GUIDES } from './businessEnglish.ts';
import { MANDARIN_GUIDES } from './mandarin.ts';
import { SPANISH_GUIDES } from './spanish.ts';
import type { Guide } from './types.ts';
import type { LaunchLanguage } from '../scenarios.ts';

export type { Guide, GuideExample, GuideQuestion } from './types.ts';

export const GUIDES: Guide[] = [...BUSINESS_ENGLISH_GUIDES, ...SPANISH_GUIDES, ...MANDARIN_GUIDES];

export function getGuides(language: LaunchLanguage): Guide[] {
  return GUIDES.filter((guide) => guide.language === language);
}

export function findGuide(id: string | undefined): Guide | undefined {
  return GUIDES.find((guide) => guide.id === id);
}
