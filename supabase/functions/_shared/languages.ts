/**
 * Every language Voxa knows about, in one place. The app reads this same file through
 * `constants/languages.ts`, so the app and the server can't disagree. Keep it free of imports.
 *
 * A language or dialect is never shown because it is listed here. French and Arabic also need their
 * switch, on both sides (see `isTrackEnabled`), and `evidence` says what has really been checked.
 */

/** `verified`: checked with real output. `unverified`: built, but nobody has checked real output yet. */
export type Evidence = "verified" | "unverified" | "unsupported" | "planned";

export type Capability =
  | "text"
  | "speechToText"
  | "voicePlayback"
  | "translation"
  | "corrections"
  | "dialectAccuracy"
  | "nativeCoaching"
  | "rightToLeft"
  | "automatedTests";

export type LearningPathId = "business_english" | "spanish" | "mandarin" | "french" | "arabic";
export type LanguageCode = "en" | "es" | "zh" | "fr" | "ar" | "pt" | "ja" | "ko" | "ht" | "kea";
export type DialectId =
  | "france"
  | "canada"
  | "msa"
  | "egyptian"
  | "levantine"
  | "gulf"
  | "moroccan";

export type Dialect = {
  id: DialectId;
  label: string;
  hint: string;
  /** What the phone's speech recognition is asked for. Null when Apple lists no matching locale. */
  speechLocale: string | null;
  /** How the coach is told to write, including the differences that are easy to get wrong. */
  coachBrief: string;
};

export type LanguageTrack = {
  /** What the server and the database call this path. */
  id: LearningPathId;
  /** What this app has always saved on the phone. It only differs for Business English. */
  appId: "english_business" | "spanish" | "mandarin" | "french" | "arabic";
  code: LanguageCode;
  /** The name of the learning path. */
  label: string;
  hint: string;
  /** The language itself, as the coach's instructions name it. */
  languageName: string;
  direction: "ltr" | "rtl";
  writingSystem: string;
  speechLocale: string;
  /** Latin spelling that a learner can ask for under each line. */
  romanization?: { label: string; rule: string };
  /** Off until its switch is on. Released languages have no switch. */
  switchName?: string;
  /** The first one is the default. Others need their own switch as well. */
  dialects: Dialect[];
  evidence: Record<Capability, Evidence>;
  /** Arabic scores much lower on the smaller model, so the larger one answers first. */
  preferLargerModel?: boolean;
};

const RELEASED: Record<Capability, Evidence> = {
  text: "verified",
  speechToText: "unverified",
  voicePlayback: "verified",
  translation: "unverified",
  corrections: "unverified",
  dialectAccuracy: "unsupported",
  nativeCoaching: "unverified",
  rightToLeft: "unsupported",
  automatedTests: "verified",
};

const SWITCHED_OFF: Record<Capability, Evidence> = {
  text: "unverified",
  speechToText: "unverified",
  voicePlayback: "unverified",
  translation: "unverified",
  corrections: "unverified",
  dialectAccuracy: "unverified",
  nativeCoaching: "unverified",
  rightToLeft: "unsupported",
  automatedTests: "verified",
};

export const LANGUAGE_TRACKS: LanguageTrack[] = [
  {
    id: "business_english",
    appId: "english_business",
    code: "en",
    label: "Business English",
    hint: "Meetings, interviews, professional tone",
    languageName: "English",
    direction: "ltr",
    writingSystem: "Latin",
    speechLocale: "en-US",
    dialects: [],
    evidence: RELEASED,
  },
  {
    id: "spanish",
    appId: "spanish",
    code: "es",
    label: "Spanish",
    hint: "Natural conversational Spanish",
    languageName: "Spanish",
    direction: "ltr",
    writingSystem: "Latin",
    speechLocale: "es-US",
    dialects: [],
    evidence: { ...RELEASED, voicePlayback: "unverified", text: "unverified" },
  },
  {
    id: "mandarin",
    appId: "mandarin",
    code: "zh",
    label: "Mandarin",
    hint: "Mandarin with pinyin when helpful",
    languageName: "Mandarin Chinese (简体)",
    direction: "ltr",
    writingSystem: "Simplified Chinese",
    speechLocale: "zh-CN",
    romanization: { label: "Pinyin", rule: "in Hanyu Pinyin with tone marks, without characters" },
    dialects: [],
    evidence: { ...RELEASED, voicePlayback: "unverified", text: "unverified" },
  },
  {
    id: "french",
    appId: "french",
    code: "fr",
    label: "French",
    hint: "Everyday and professional French",
    languageName: "French",
    direction: "ltr",
    writingSystem: "Latin",
    speechLocale: "fr-FR",
    switchName: "FRENCH",
    dialects: [
      {
        id: "france",
        label: "French (France)",
        hint: "The French spoken in France",
        speechLocale: "fr-FR",
        coachBrief:
          "Write the French of France. Say “week-end”, “petit déjeuner”, “déjeuner” and “dîner” for the three meals, and “soixante-dix”.",
      },
      {
        id: "canada",
        label: "French (Canada)",
        hint: "The French spoken in Québec",
        speechLocale: "fr-CA",
        coachBrief:
          "Write the French of Québec. Say “fin de semaine”, “déjeuner”, “dîner” and “souper” for the three meals, “courriel”, “magasiner” and “bienvenue” for “you’re welcome” when they fit. Never use slang as a joke or a stereotype.",
      },
    ],
    evidence: SWITCHED_OFF,
  },
  {
    id: "arabic",
    appId: "arabic",
    code: "ar",
    label: "Arabic",
    hint: "Modern Standard Arabic",
    languageName: "Arabic",
    direction: "rtl",
    writingSystem: "Arabic",
    speechLocale: "ar-SA",
    romanization: {
      label: "Latin letters",
      rule: "in simple Latin letters that show how it is said, without Arabic letters and without numbers for sounds",
    },
    switchName: "ARABIC",
    preferLargerModel: true,
    dialects: [
      {
        id: "msa",
        label: "Modern Standard Arabic",
        hint: "News, books and formal speech, understood everywhere",
        speechLocale: "ar-SA",
        coachBrief:
          "Write Modern Standard Arabic (الفصحى) with standard grammar. Never mix in words from a spoken dialect.",
      },
      {
        id: "egyptian",
        label: "Egyptian Arabic",
        hint: "Everyday speech in Egypt",
        speechLocale: "ar-EG",
        coachBrief:
          "Write Egyptian Arabic (العامية المصرية) as spoken in Cairo: “إزيك”, “عايز”, “دلوقتي”, “إيه”, “فين”, “مش”, “كويس”. Never use Levantine, Gulf or Moroccan words, and don’t slip into Modern Standard Arabic.",
      },
      {
        id: "levantine",
        label: "Levantine Arabic",
        hint: "Everyday speech in Lebanon, Syria, Jordan and Palestine",
        speechLocale: "ar-LB",
        coachBrief:
          "Write Levantine Arabic (الشامي): “كيفك”, “بدي”, “هلق”, “شو”, “وين”, “مش”, “منيح”. Never use Egyptian, Gulf or Moroccan words, and don’t slip into Modern Standard Arabic.",
      },
      {
        id: "gulf",
        label: "Gulf Arabic",
        hint: "Everyday speech in the Gulf countries",
        speechLocale: "ar-AE",
        coachBrief:
          "Write Gulf Arabic (الخليجي): “شلونك”, “أبغى”, “الحين”, “شنو” or “وش”, “وين”, “مو”, “زين”. Never use Egyptian, Levantine or Moroccan words, and don’t slip into Modern Standard Arabic.",
      },
      {
        id: "moroccan",
        label: "Moroccan Darija",
        hint: "Everyday speech in Morocco",
        speechLocale: "ar-MA",
        coachBrief:
          "Write Moroccan Darija (الدارجة المغربية) in Arabic letters: “لاباس”, “بغيت”, “دابا”, “شنو”, “فين”, “ماشي”, “مزيان”. Never use Egyptian, Levantine or Gulf words, and don’t slip into Modern Standard Arabic.",
      },
    ],
    evidence: { ...SWITCHED_OFF, rightToLeft: "unverified" },
  },
];

/** Not built, only listed so documents and future work start from the same names. Never shown in the app. */
export const PLANNED_LANGUAGES: { code: LanguageCode; label: string; direction: "ltr" | "rtl"; note: string }[] = [
  { code: "pt", label: "Portuguese", direction: "ltr", note: "Choose Brazil or Portugal first." },
  { code: "ja", label: "Japanese", direction: "ltr", note: "Needs furigana or romaji, and politeness levels." },
  { code: "ko", label: "Korean", direction: "ltr", note: "Needs politeness levels." },
  { code: "ht", label: "Haitian Creole", direction: "ltr", note: "The current voice models don’t list it." },
  { code: "kea", label: "Cape Verdean Creole", direction: "ltr", note: "No listed voice, and spelling and islands vary." },
];

/** Languages the coach can explain things in. Only English is on without a switch. */
export const COACHING_LANGUAGES: { code: LanguageCode; label: string; nativeName: string; direction: "ltr" | "rtl" }[] = [
  { code: "en", label: "English", nativeName: "English", direction: "ltr" },
  { code: "es", label: "Spanish", nativeName: "Español", direction: "ltr" },
  { code: "zh", label: "Chinese (Simplified)", nativeName: "简体中文", direction: "ltr" },
  { code: "fr", label: "French", nativeName: "Français", direction: "ltr" },
  { code: "ar", label: "Arabic", nativeName: "العربية", direction: "rtl" },
  { code: "pt", label: "Portuguese", nativeName: "Português", direction: "ltr" },
];

/** Reads one switch by name, for example `FRENCH_ENABLED`. */
export type ReadSwitch = (name: string) => string | undefined;

function list(raw: string | undefined): string[] {
  return (raw ?? "").toLowerCase().split(",").map((item) => item.trim()).filter(Boolean);
}

export function getTrack(id: string): LanguageTrack | undefined {
  return LANGUAGE_TRACKS.find((track) => track.id === id || track.appId === id);
}

/** On when it was released before, or when its own `<NAME>_ENABLED` switch is `true`. */
export function isTrackEnabled(track: LanguageTrack, read: ReadSwitch): boolean {
  return !track.switchName || read(`${track.switchName}_ENABLED`)?.trim().toLowerCase() === "true";
}

/** The default dialect, plus the ones named in `<NAME>_DIALECTS`, for example `egyptian,levantine`. */
export function enabledDialects(track: LanguageTrack, read: ReadSwitch): Dialect[] {
  if (!track.switchName || !isTrackEnabled(track, read)) return [];
  const extra = list(read(`${track.switchName}_DIALECTS`));
  return track.dialects.filter((dialect, index) => index === 0 || extra.includes(dialect.id));
}

/** English, plus the codes named in `COACHING_LANGUAGES`, for example `ar,es`. */
export function enabledCoachingLanguages(read: ReadSwitch) {
  const extra = list(read("COACHING_LANGUAGES"));
  return COACHING_LANGUAGES.filter(({ code }) => code === "en" || extra.includes(code));
}

/**
 * Everyday words that belong to one dialect only. Finding another dialect's word means that the
 * reply isn't what its label says. Missing words prove nothing, so this never counts as a check that
 * a dialect is right: a fluent speaker still has to read real replies first.
 */
const DIALECT_WORDS: Partial<Record<DialectId, string[]>> = {
  egyptian: ["دلوقتي", "إزيك", "ازيك", "عايز", "عاوز", "عايزة", "عاوزة"],
  levantine: ["هلق", "هلأ", "بدي", "بدك", "منيح"],
  gulf: ["شلونك", "أبغى", "ابغى", "تبغى"],
  moroccan: ["دابا", "لاباس", "مزيان", "كيداير", "واخا"],
};

export function usesAnotherDialect(text: string, dialect: string | undefined): boolean {
  if (!dialect || !getTrack("arabic")!.dialects.some(({ id }) => id === dialect)) return false;
  const words = new Set(text.match(/[\p{Script=Arabic}\p{M}]+/gu) ?? []);
  return Object.entries(DIALECT_WORDS).some(
    ([id, markers]) => id !== dialect && markers!.some((marker) => words.has(marker)),
  );
}
