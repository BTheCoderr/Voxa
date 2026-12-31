/** Arabic, and the other right-to-left scripts, so a mixed line follows its first real letter. */
const RTL_LETTER = /[\p{Script=Arabic}\p{Script=Hebrew}]/u;
const FIRST_LETTER = /\p{L}/u;

export function isRightToLeft(text: string): boolean {
  const first = text.match(FIRST_LETTER)?.[0];
  return first !== undefined && RTL_LETTER.test(first);
}

/** Lays out one piece of text by its own language, whatever language the phone uses. */
export function directionStyle(text: string) {
  return isRightToLeft(text) ? ({ writingDirection: 'rtl', textAlign: 'right' } as const) : null;
}
