/** Compares lines the way a listener would. Shared by the app and the server. Keep it free of imports. */

/** Short vowels, tanween, shadda, sukun and the small alef that Arabic books for learners add. */
const VOWEL_MARKS = /[\u064B-\u0652\u0670]/g;

export function stripVowelMarks(text: string): string {
  return text.replace(VOWEL_MARKS, "");
}

/** Without case, accents, vowel marks, punctuation or stretched letters: the things dictation gets wrong. */
export function spokenKey(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\p{M}\u0640]/gu, "")
    .replace(/ى/g, "ي")
    .replace(/[’'-]/g, " ")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}
