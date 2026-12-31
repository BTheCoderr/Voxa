/** Pure helpers for on-device speech to text, so they can be unit tested. */

/** Some phones send each sentence on its own, others send everything so far. This handles both. */
export function joinTranscript(before: string, next: string): string {
  const said = before.trim();
  const heard = next.trim();
  if (!said || heard.toLowerCase().startsWith(said.toLowerCase())) return heard || said;
  if (!heard) return said;
  const noSpace = /[\p{Script=Han}。！？，]$/u.test(said);
  return noSpace ? `${said}${heard}` : `${said} ${heard}`;
}

/**
 * The recognizer to ask for. A phone without the exact one may still know the language with another
 * region, such as fr-CA for fr-FR. Null when it doesn't know the language at all.
 */
export function pickSpeechLocale(wanted: string, onPhone: readonly string[]): string | null {
  if (onPhone.length === 0) return wanted;
  const same = (a: string, b: string) => a.replace('_', '-').toLowerCase() === b.replace('_', '-').toLowerCase();
  const language = (locale: string) => locale.split(/[-_]/)[0]!.toLowerCase();
  return (
    onPhone.find((locale) => same(locale, wanted)) ??
    onPhone.find((locale) => language(locale) === language(wanted)) ??
    null
  );
}

export type HeardWord = { text: string; heard: boolean };

/** Vowel marks and accents are left out of the comparison: phones write them inconsistently. */
const plain = (word: string) =>
  word
    .normalize('NFD')
    .replace(/[\p{M}\u0640]/gu, '')
    .replace(/ى/g, 'ي')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, '');

function words(text: string): string[] {
  return text.match(/\p{Script=Han}|[^\s\p{Script=Han}]+/gu) ?? [];
}

/**
 * Which words of a phrase the phone wrote down, in order. It says what the phone heard, not how
 * well something was pronounced, so callers must never show it as a score.
 */
export function compareRepeat(target: string, heard: string): HeardWord[] {
  const wanted = words(target);
  const said = words(heard).map(plain).filter(Boolean);
  const keys = wanted.map(plain);
  // Longest common run of words in order.
  const table = Array.from({ length: wanted.length + 1 }, () => new Array<number>(said.length + 1).fill(0));
  for (let i = wanted.length - 1; i >= 0; i -= 1) {
    for (let j = said.length - 1; j >= 0; j -= 1) {
      table[i]![j] = keys[i] === said[j] ? table[i + 1]![j + 1]! + 1 : Math.max(table[i + 1]![j]!, table[i]![j + 1]!);
    }
  }
  let j = 0;
  return wanted.map((text, i) => {
    if (!keys[i]) return { text, heard: true };
    while (j < said.length && keys[i] !== said[j] && table[i]![j] === table[i]![j + 1]) j += 1;
    const match = j < said.length && keys[i] === said[j];
    if (match) j += 1;
    return { text, heard: match };
  });
}
