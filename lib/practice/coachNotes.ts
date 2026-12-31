import type { SavedPhrase } from '../phrases/phrasebook';
import { t } from '../i18n/core.ts';

type Pattern = { focus: string | null; strength: string | null };

/**
 * What the coach is told about earlier practices. Only skill names and phrases the learner saved,
 * never earlier conversations. The same text is shown in Coach settings.
 */
export function coachNotes({ focus, strength }: Pattern, phrases: SavedPhrase[]): string {
  const learning = phrases.slice(0, 3).map(({ text }) => `“${text}”`);
  return [
    focus && t('Often works on: {skill}.', { skill: focus.toLowerCase() }),
    strength && t('Does well at: {skill}.', { skill: strength.toLowerCase() }),
    learning.length > 0 && t('Is learning these phrases: {phrases}.', { phrases: learning.join(t(', ')) }),
  ]
    .filter(Boolean)
    .join(' ');
}
