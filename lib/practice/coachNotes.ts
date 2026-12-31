import type { SavedPhrase } from '../phrases/phrasebook';

type Pattern = { focus: string | null; strength: string | null };

/**
 * What the coach is told about earlier practices. Only skill names and phrases the learner saved,
 * never earlier conversations. The same text is shown in Coach settings.
 */
export function coachNotes({ focus, strength }: Pattern, phrases: SavedPhrase[]): string {
  const learning = phrases.slice(0, 3).map(({ text }) => `“${text}”`);
  return [
    focus && `Often works on: ${focus.toLowerCase()}.`,
    strength && `Does well at: ${strength.toLowerCase()}.`,
    learning.length > 0 && `Is learning these phrases: ${learning.join(', ')}.`,
  ]
    .filter(Boolean)
    .join(' ');
}
