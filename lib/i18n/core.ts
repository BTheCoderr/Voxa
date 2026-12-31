/**
 * The language of the app itself. It is separate from the language someone is learning and from the
 * language the coach explains things in.
 *
 * English text in the code is the key, so a missing translation shows English instead of a blank.
 * Text that is looked up through a variable, such as `t(scenario.title)`, is collected in `sources.ts`.
 * No native imports, so unit tests can load it. `setup.ts` picks the language when the app starts.
 */
import { AR } from './ar.ts';
import { AR_CONTENT } from './arContent.ts';
import { FR } from './fr.ts';
import { FR_CONTENT } from './frContent.ts';
import { LESSONS_AR, LESSONS_FR } from './lessons.ts';

export type InterfaceLanguage = 'en' | 'fr' | 'ar';
type PluralForm = 'zero' | 'one' | 'two' | 'few' | 'many' | 'other';
export type Plural = Partial<Record<PluralForm, string>> & { other: string };
export type Catalog = Record<string, string | Plural>;
type Values = Record<string, string | number | null | undefined>;

export const CATALOGS: Record<Exclude<InterfaceLanguage, 'en'>, Catalog> = {
  fr: { ...LESSONS_FR, ...FR_CONTENT, ...FR },
  ar: { ...LESSONS_AR, ...AR_CONTENT, ...AR },
};

let current: InterfaceLanguage = 'en';

export function setInterfaceLanguage(language: InterfaceLanguage): void {
  current = language;
}

export function interfaceLanguage(): InterfaceLanguage {
  return current;
}

export function isInterfaceRtl(): boolean {
  return current === 'ar';
}

/** Hermes has no `Intl.PluralRules`, so these are the CLDR rules for the languages here. */
export function pluralForm(language: InterfaceLanguage, count: number): PluralForm {
  if (language === 'fr') return count < 2 ? 'one' : 'other';
  if (language === 'en') return count === 1 ? 'one' : 'other';
  if (count === 0) return 'zero';
  if (count === 1) return 'one';
  if (count === 2) return 'two';
  const rest = count % 100;
  return rest >= 3 && rest <= 10 ? 'few' : rest >= 11 ? 'many' : 'other';
}

/** Keeps a Latin name or price inside Arabic from pulling the punctuation around it out of place. */
const isolate = (value: string) => (/\p{L}|\d/u.test(value) ? `\u2068${value}\u2069` : value);

function fill(text: string, values: Values | undefined, language: InterfaceLanguage): string {
  if (!values) return text;
  return text.replace(/\{(\w+)\}/g, (whole, name: string) => {
    if (!(name in values)) return whole;
    const value = String(values[name] ?? '');
    return language === 'ar' ? isolate(value) : value;
  });
}

/** Any text in a language of your choice, for explanations that don't follow the app's language. */
export function translate(language: InterfaceLanguage, source: string, values?: Values): string {
  const found = language === 'en' ? undefined : CATALOGS[language][source];
  return fill(typeof found === 'string' ? found : (found?.other ?? source), values, language);
}

export function hasTranslation(language: InterfaceLanguage, source: string): boolean {
  return language === 'en' || source in CATALOGS[language];
}

export function t(source: string, values?: Values): string {
  return translate(current, source, values);
}

/** For text with a number in it. `{count}` is the number, and `other` is the key in the catalogs. */
export function tn(count: number, one: string, other: string, values?: Values): string {
  const all = { count, ...values };
  if (current === 'en') return fill(count === 1 ? one : other, all, 'en');
  const found = CATALOGS[current][other];
  if (!found) return fill(count === 1 ? one : other, all, current);
  return fill(typeof found === 'string' ? found : (found[pluralForm(current, count)] ?? found.other), all, current);
}

/** For dates. Western digits everywhere, so numbers look the same in every part of the app. */
export function dateLocale(): string | undefined {
  return current === 'en' ? undefined : current === 'ar' ? 'ar-u-nu-latn' : 'fr-FR';
}
