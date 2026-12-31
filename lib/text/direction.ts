import { isInterfaceRtl } from '../i18n/core.ts';

const RTL_LETTER = /[\p{Script=Arabic}\p{Script=Hebrew}]/u;
const LETTER = /\p{L}/u;
/** A phrase quoted inside an explanation, often in the other language. */
const QUOTE = /([«“])(\s*)([^«»“”]+?)(\s*)([»”])/gu;

/** In a mirrored layout, React Native on a phone swaps `left` and `right` in text styles. Browsers don't. */
let mirrored = false;
export function setLayoutMirrored(value: boolean): void {
  mirrored = value;
}

const align = (side: 'left' | 'right') => (mirrored ? (side === 'left' ? 'right' : 'left') : side);

/** A mixed line follows the language of its first word that isn't inside quotes. */
export function isRightToLeft(text: string): boolean {
  const first = (text.replace(QUOTE, ' ').match(LETTER) ?? text.match(LETTER))?.[0];
  return first !== undefined && RTL_LETTER.test(first);
}

/**
 * Keeps punctuation where a reader expects it: French signs never start a line on their own, and a
 * quoted phrase or a “+20” in the other direction stays in one piece.
 */
export function tidyText(text: string, rtl = isRightToLeft(text)): string {
  const spaced = text.replace(/ (?=[?!:;»])/g, '\u00a0').replace(/« /g, '«\u00a0');
  const quoted = spaced.replace(QUOTE, (whole, open, before, inside, after, close) =>
    LETTER.test(inside) && isRightToLeft(inside) !== rtl ? `${open}${before}\u2068${inside}\u2069${after}${close}` : whole,
  );
  return rtl ? quoted.replace(/(?<![\p{L}\d])[+-]\d+/gu, '\u2066$&\u2069') : quoted;
}

/**
 * Lays out one piece of text by its own language, whatever language the app is in. Short Latin names
 * and numbers stay on the side the Arabic layout starts from. Sentences, and every phrase to practice
 * (`phrase`), go to their own side.
 */
export function directionStyle(text: string, phrase = false) {
  if (isRightToLeft(text)) {
    // Spaced-out letters break the joins between Arabic letters.
    return { writingDirection: 'rtl', textAlign: align('right'), letterSpacing: 0 } as const;
  }
  if (!isInterfaceRtl() || !/[\p{L}\d]/u.test(text)) return null;
  const sentence = (phrase && LETTER.test(text)) || text.trim().split(/\s+/).length > 3;
  return { writingDirection: 'ltr', textAlign: align(sentence ? 'left' : 'right') } as const;
}

/** Icons that point somewhere follow the reading direction of the app. */
export function pointingIcon<T extends 'chevron-forward' | 'chevron-back'>(name: T): 'chevron-forward' | 'chevron-back' {
  if (!isInterfaceRtl()) return name;
  return name === 'chevron-forward' ? 'chevron-back' : 'chevron-forward';
}
