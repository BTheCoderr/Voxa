import { spokenKey } from '../../supabase/functions/_shared/textKeys.ts';

export type PhraseSegment = { text: string; changed: boolean };

/** Words and spaces stay whole; Chinese has no spaces, so each character is its own token. */
function tokenize(text: string): string[] {
  return text.match(/[\u3400-\u9fff]|\s+|[^\s\u3400-\u9fff]+/g) ?? [];
}

/**
 * Splits an improved phrase so only the part that differs from the original is marked.
 * A complete rewrite, or a change that only removes words, has nothing useful to mark.
 */
export function highlightChange(original: string, improved: string): PhraseSegment[] {
  const from = tokenize(original.trim());
  const to = tokenize(improved.trim());
  // Vowel marks that only the coach writes aren't a change.
  const normalize = (token: string) => (/\p{Script=Arabic}/u.test(token) ? spokenKey(token) : token.toLowerCase().replace(/’/g, "'"));
  const same = (a?: string, b?: string) =>
    a !== undefined && b !== undefined && normalize(a) === normalize(b);

  let start = 0;
  while (start < to.length && same(from[start], to[start])) start += 1;

  let end = 0;
  while (
    end < to.length - start &&
    end < from.length - start &&
    same(from[from.length - 1 - end], to[to.length - 1 - end])
  ) {
    end += 1;
  }

  // Keep spaces outside the highlight.
  let stop = to.length - end;
  while (start < stop && !to[start]!.trim()) start += 1;
  while (stop > start && !to[stop - 1]!.trim()) stop -= 1;

  if (stop <= start || (start === 0 && stop === to.length)) {
    return [{ text: improved.trim(), changed: false }];
  }

  return [
    { text: to.slice(0, start).join(''), changed: false },
    { text: to.slice(start, stop).join(''), changed: true },
    { text: to.slice(stop).join(''), changed: false },
  ].filter((segment) => segment.text.length > 0);
}
