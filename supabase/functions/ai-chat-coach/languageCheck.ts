/**
 * Catches answers in the wrong language before anyone sees them. It only finds clear cases: a line it
 * can't judge passes, and passing never means that the language is good. No Deno imports.
 */
import type { LanguageCode } from "../_shared/languages.ts";
import { spokenKey } from "../_shared/textKeys.ts";
import type { ChatCoachResponse } from "./providers/types.ts";
import type { CoachRequest } from "./request.ts";

const COMMON_WORDS: Partial<Record<LanguageCode, string>> = {
  en: "the and you your is are was to of it that what have do for with this my in on would can i we or not no yes please from at he she they how when where here there did been will much more some any very but if am has had us an by as were me about could should let good",
  fr: "le la les des est et vous tu je une un que qui dans pour avec pas c est votre ton sur ce au du il elle on ne se me nous sont avez plus mais ou où quoi quel quelle comment bien merci oui non à y en cette ces mon ma mes j d l s n qu m si suis depuis combien de ai as été fait",
  es: "el los las que es y usted tu yo una un en para con no por su mi como pero del al muy más o sí qué cómo dónde me se lo le te está son tiene hay si gracias cuando este esta",
  pt: "o os as que é e você eu uma um em para com não por seu meu como mas do da muito",
};
const WORDS = Object.fromEntries(Object.entries(COMMON_WORDS).map(([code, words]) => [code, new Set(words.split(" "))]));

/** Quotes hold phrases in the other language on purpose. */
const QUOTED = /«[^»]*»|“[^”]*”|"[^"]*"|`[^`]*`/gu;

const share = (text: string, script: RegExp) => {
  const letters = text.match(/\p{L}/gu) ?? [];
  return letters.length ? letters.filter((letter) => script.test(letter)).length / letters.length : 0;
};

export function isWrongLanguage(text: string, expected: LanguageCode): boolean {
  const plain = text.replace(QUOTED, " ");
  if ((plain.match(/\p{L}/gu) ?? []).length < 8) return false;
  const arabic = share(plain, /\p{Script=Arabic}/u);
  const han = share(plain, /\p{Script=Han}/u);
  if (expected === "ar") return arabic < 0.5;
  if (expected === "zh") return han < 0.5;
  if (arabic > 0.3 || han > 0.3) return true;
  if (!WORDS[expected]) return false;

  const words = plain.toLowerCase().match(/\p{L}+/gu) ?? [];
  const count = (code: string) => words.filter((word) => WORDS[code]!.has(word)).length;
  const own = count(expected);
  // Spanish and Portuguese share too many words to tell apart this way.
  const others = Object.keys(WORDS).filter((code) => code !== expected && !(["es", "pt"].includes(code) && ["es", "pt"].includes(expected)));
  return others.some((code) => count(code) >= (own === 0 ? 2 : 3) && count(code) > own * 2);
}

/** Throws when the main text is in the wrong language, so the next model answers instead. */
export function checkLanguages(result: ChatCoachResponse, request: CoachRequest): ChatCoachResponse {
  const { coachingLanguage, mode, track } = request;
  const main = mode === "practice" ? track.code : coachingLanguage;
  if (isWrongLanguage(result.reply, main)) throw new Error("Coach response used the wrong language");
  const { review } = result;
  if (review && isWrongLanguage([review.headline, review.strength, review.focus, review.nextMission].join(" "), coachingLanguage)) {
    throw new Error("Coach response used the wrong language");
  }

  const inCoaching = (text: string) => (isWrongLanguage(text, coachingLanguage) ? "" : text);
  const { replyTranslation, ...rest } = result;
  return {
    ...rest,
    ...(replyTranslation && inCoaching(replyTranslation) ? { replyTranslation } : {}),
    encouragement: inCoaching(result.encouragement),
    corrections: result.corrections
      // Dictation leaves out accents, vowel marks and punctuation, so those are never mistakes.
      .filter(({ improved, original }) => !original || !improved || spokenKey(original) !== spokenKey(improved))
      .filter(({ improved }) => !improved || !isWrongLanguage(improved, track.code))
      .map(({ meaning, ...correction }) => ({
        ...correction,
        explanation: inCoaching(correction.explanation),
        ...(meaning && inCoaching(meaning) ? { meaning } : {}),
      })),
  };
}
