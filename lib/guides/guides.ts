import { GUIDE_PINYIN } from '../../constants/guides/pinyin.ts';
import type { Guide } from '../../constants/guides/types.ts';
import type { UserLevel } from '../realtime/types';

/** Finding guides and following progress through them. Free of React Native imports for tests. */

export const LEVEL_ORDER: UserLevel[] = ['beginner', 'intermediate', 'advanced'];

/** When each guide was finished. */
export type GuideProgress = Record<string, number>;

export function readGuideProgress(raw: string | null): GuideProgress {
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return Object.fromEntries(Object.entries(parsed).filter((entry): entry is [string, number] => Number.isFinite(entry[1])));
  } catch {
    return {};
  }
}

/** The first unfinished guide at the learner’s level or above, then anything left below it. */
export function nextGuide(guides: Guide[], level: UserLevel, done: GuideProgress): Guide | undefined {
  const open = guides.filter(({ id }) => !(id in done));
  const from = LEVEL_ORDER.indexOf(level);
  return open.find((guide) => LEVEL_ORDER.indexOf(guide.level) >= from) ?? open[0];
}

/** Accents and tone marks don’t matter, so “que tu” finds “qué tú” and “mai” finds “mǎi”. */
const plain = (text: string) =>
  text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[“”"‘’'¿?¡!.,…]/g, '').replace(/\s+/g, ' ').trim();

const searchText = (guide: Guide): string[] => [
  guide.title,
  guide.question,
  ...guide.explain,
  ...guide.pattern.flatMap(({ say, when }) => [when, say]),
  ...guide.examples.flatMap(({ means, roman = '', text }) => [text, means, roman]),
  ...guide.mistakes.flatMap(({ right, why, wrong }) => [wrong, right, why]),
];

/** Every word has to be somewhere in the guide. A match in the title or the question comes first. */
export function searchGuides(guides: Guide[], query: string): Guide[] {
  const words = plain(query).split(' ').filter(Boolean);
  if (words.length === 0) return guides;
  const has = (text: string) => words.every((word) => ` ${text}`.includes(/\p{Script=Han}/u.test(word) ? word : ` ${word}`));
  const found = guides.filter((guide) => has(plain(searchText(guide).join(' '))));
  const inTitle = (guide: Guide) => has(plain(`${guide.title} ${guide.question}`));
  return [...found.filter(inTitle), ...found.filter((guide) => !inTitle(guide))];
}

const CHINESE = /\p{Script=Han}[\p{Script=Han}，。？！]*/gu;

export function chineseParts(text: string): string[] {
  return [...new Set([...text.matchAll(CHINESE)].map(([part]) => part.replace(/[，。？！]+$/, '')))];
}

/** Pinyin for the Chinese in a line, leaving out what the line already spells out. */
export function readingFor(text: string): string | undefined {
  const parts = chineseParts(text).filter((part) => GUIDE_PINYIN[part] && !text.includes(GUIDE_PINYIN[part]));
  if (parts.length === 0) return undefined;
  const whole = parts.length === 1 && text.replace(/[，。？！]+$/, '') === parts[0];
  return whole ? GUIDE_PINYIN[parts[0]!] : parts.map((part) => `${part} ${GUIDE_PINYIN[part]}`).join(' · ');
}
