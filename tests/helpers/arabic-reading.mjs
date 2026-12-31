/**
 * Whether a reading in Latin letters can belong to an Arabic line with vowel marks. It compares the
 * consonants, so it finds a reading that lost, gained or mixed up a word. It can't judge how the
 * line sounds, or whether the Arabic is good.
 */
const LETTERS = {
  ب: 'b', ت: 't', ث: '(?:th|t)', ج: 'j', ح: 'h', خ: 'kh', د: 'd', ذ: 'dh', ر: 'r', ز: 'z', س: 's', ش: 'sh', ص: 's', ض: 'd',
  ط: 't', ظ: '(?:z|dh)', غ: 'gh', ف: 'f', ق: 'q', ك: 'k', ل: 'l', م: 'm', ن: 'n', ه: 'h', و: 'w', ي: 'y', ة: '[ht]', ى: 'y',
};
const SUN = 'تثدذرزسشصضطظلن';

export function readingFits(arabic, latin) {
  const pattern = arabic
    .normalize('NFC')
    .split(/\s+/)
    .map((word) =>
      word
        .replace(/[\u064B\u064C\u064D]/g, 'N')
        .replace(/[\p{M}\u0640]/gu, '')
        // The l of "the" is not heard before these letters, though some readings still write it.
        .replace(new RegExp(`^([وفبك]?)[اٱ]ل(?=[${SUN}])`), '$1L')
        .replace(/^لل/, 'ل'),
    )
    // Without vowel marks, an ending such as -un is heard but not written.
    .join((arabic.match(/[\u064B-\u0652]/g) ?? []).length > arabic.length / 5 ? '' : 'N')
    .replace(/[^\u0621-\u064ANL]/g, '')
    .replace(/./gu, (letter) => ({ N: 'n?', L: 'l*' })[letter] ?? (LETTERS[letter] ? `(?:${LETTERS[letter]})${/[ويىة]/.test(letter) ? '*' : '+'}` : ''));
  const consonants = latin
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z]|[aeiou]/g, '');
  return new RegExp(`^${pattern}$`).test(consonants);
}
