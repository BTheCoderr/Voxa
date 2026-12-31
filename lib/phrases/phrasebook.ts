import { stripVowelMarks } from '../../supabase/functions/_shared/textKeys.ts';

/** Phrases someone chose to keep, and when to look at each again. Free of React Native imports for tests. */

export type PhraseKind = 'phrase' | 'word' | 'correction';

export type SavedPhrase = {
  id: string;
  text: string;
  meaning?: string;
  /** Why it is said this way, or a grammar note. */
  note?: string;
  /** What the learner said first, for a corrected sentence. */
  original?: string;
  path: string;
  kind: PhraseKind;
  addedAt: number;
  dueAt: number;
  /** How many reviews in a row went well. */
  step: number;
};

export type NewPhrase = Pick<SavedPhrase, 'text' | 'path' | 'kind'> & Partial<Pick<SavedPhrase, 'meaning' | 'note' | 'original'>>;

const DAY = 24 * 60 * 60 * 1000;
/** Days until the next look, longer each time it goes well. */
const INTERVALS = [1, 3, 7, 14, 30, 60];
export const MAX_PHRASES = 500;

/** The same Arabic line with and without its vowel marks is one phrase. */
const normalize = (text: string) =>
  stripVowelMarks(text).trim().toLowerCase().replace(/[\s.,!?¿¡。，！？؟،]+/g, ' ').trim();

export function phraseId(path: string, text: string): string {
  return `${path}:${normalize(text)}`;
}

/** Saving the same phrase again keeps its review history and fills in what was missing. */
export function addPhrase(phrases: SavedPhrase[], added: NewPhrase, now = Date.now()): SavedPhrase[] {
  const text = added.text.trim();
  if (!normalize(text)) return phrases;
  const id = phraseId(added.path, text);
  const existing = phrases.find((phrase) => phrase.id === id);
  if (existing) return phrases.map((phrase) => (phrase === existing ? { ...added, ...existing } : phrase));
  return [{ ...added, text, id, addedAt: now, dueAt: now + DAY, step: 0 }, ...phrases].slice(0, MAX_PHRASES);
}

export function removePhrase(phrases: SavedPhrase[], id: string): SavedPhrase[] {
  return phrases.filter((phrase) => phrase.id !== id);
}

/** A phrase that wasn't remembered comes back tomorrow. It never counts against anyone. */
export function reviewPhrase(phrases: SavedPhrase[], id: string, remembered: boolean, now = Date.now()): SavedPhrase[] {
  return phrases.map((phrase) => {
    if (phrase.id !== id) return phrase;
    const step = remembered ? phrase.step + 1 : 0;
    const days = INTERVALS[Math.min(step, INTERVALS.length - 1)]!;
    return { ...phrase, step, dueAt: now + days * DAY };
  });
}

export function duePhrases(phrases: SavedPhrase[], path: string, now = Date.now()): SavedPhrase[] {
  return phrases.filter((phrase) => phrase.path === path && phrase.dueAt <= now).sort((a, b) => a.dueAt - b.dueAt);
}

export function readPhrases(raw: string | null): SavedPhrase[] {
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (phrase): phrase is SavedPhrase =>
        typeof phrase?.id === 'string' &&
        typeof phrase.text === 'string' &&
        typeof phrase.path === 'string' &&
        Number.isFinite(phrase.dueAt) &&
        Number.isFinite(phrase.step),
    );
  } catch {
    return [];
  }
}
