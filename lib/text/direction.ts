import { isInterfaceRtl } from '../i18n/core.ts';

/** Arabic, and the other right-to-left scripts, so a mixed line follows its first real letter. */
const RTL_LETTER = /[\p{Script=Arabic}\p{Script=Hebrew}]/u;
const FIRST_LETTER = /\p{L}/u;

/** In a mirrored layout, React Native on a phone swaps `left` and `right` in text styles. Browsers don't. */
let mirrored = false;
export function setLayoutMirrored(value: boolean): void {
  mirrored = value;
}

const align = (side: 'left' | 'right') => (mirrored ? (side === 'left' ? 'right' : 'left') : side);

export function isRightToLeft(text: string): boolean {
  const first = text.match(FIRST_LETTER)?.[0];
  return first !== undefined && RTL_LETTER.test(first);
}

/**
 * Lays out one piece of text by its own language, whatever language the app is in. Short Latin names
 * and prices stay on the side the Arabic layout starts from. Whole sentences go to their own side.
 */
export function directionStyle(text: string) {
  if (isRightToLeft(text)) {
    // Spaced-out letters break the joins between Arabic letters.
    return { writingDirection: 'rtl', textAlign: align('right'), letterSpacing: 0 } as const;
  }
  if (!isInterfaceRtl() || !FIRST_LETTER.test(text)) return null;
  const sentence = text.trim().split(/\s+/).length > 3;
  return { writingDirection: 'ltr', textAlign: align(sentence ? 'left' : 'right') } as const;
}

/** Icons that point somewhere follow the reading direction of the app. */
export function pointingIcon<T extends 'chevron-forward' | 'chevron-back'>(name: T): 'chevron-forward' | 'chevron-back' {
  if (!isInterfaceRtl()) return name;
  return name === 'chevron-forward' ? 'chevron-back' : 'chevron-forward';
}
