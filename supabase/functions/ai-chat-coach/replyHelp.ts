/** Help shown under a coach reply. No Deno imports, so it can be unit tested. */
import { COACHING_LANGUAGES, getTrack, type LanguageCode } from "../_shared/languages.ts";

export type ReplyHelp = { replyTranslation?: string; replyRomanized?: string; suggestedReplies?: string[] };

export type HelpRequest = {
  mode: string;
  learningPath: string;
  coachingLanguage?: LanguageCode;
  includeTranslation?: boolean;
  includeRomanization?: boolean;
  suggestReplies?: boolean;
};

/** What this reply should come with. Only what the app asks for, so nobody pays for text they never see. */
export type HelpPlan = { translateTo?: string; romanize?: { label: string; rule: string }; suggest: boolean };

/** Room for the help, so a longer reply isn't cut off in the middle of its JSON. */
export const REPLY_HELP_TOKENS = 512;

export function languageLabel(code: LanguageCode): string {
  return COACHING_LANGUAGES.find((language) => language.code === code)?.label ?? "English";
}

export function planReplyHelp(request: HelpRequest): HelpPlan {
  const track = getTrack(request.learningPath);
  const practicing = request.mode === "practice";
  const coaching = request.coachingLanguage ?? "en";
  return {
    ...(practicing && request.includeTranslation && track && track.code !== coaching
      ? { translateTo: languageLabel(coaching) }
      : {}),
    ...(practicing && request.includeRomanization && track?.romanization ? { romanize: track.romanization } : {}),
    suggest: practicing && request.suggestReplies === true,
  };
}

export function helpTokens(plan: HelpPlan): number {
  return plan.translateTo || plan.romanize || plan.suggest ? REPLY_HELP_TOKENS : 0;
}

/** The JSON fields that go right after `reply`, and the rules for them. */
export function replyHelpPrompt(plan: HelpPlan): { fields: string; meaningField: string; rules: string[] } {
  const { translateTo, romanize, suggest } = plan;
  return {
    fields: [
      translateTo ? '"replyTranslation":"string",' : "",
      romanize ? '"replyRomanized":"string",' : "",
      suggest ? '"suggestedReplies":["string","string"],' : "",
    ].join(""),
    meaningField: translateTo ? ',"meaning":"string"' : "",
    rules: [
      ...(translateTo
        ? [
          "- reply stays in the practice language. Never add another language to it.",
          `- replyTranslation is a natural ${translateTo} translation of the whole reply and nothing else.`,
          `- meaning is the improved phrase translated into ${translateTo}.`,
        ]
        : []),
      ...(romanize ? [`- replyRomanized is the whole reply ${romanize.rule}.`] : []),
      ...(suggest
        ? ["- suggestedReplies is two different short answers the learner could give next, in the practice language, at their level. Never invent facts about the learner; leave a … where they fill in their own."]
        : []),
    ],
  };
}

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

/** Leaves out anything that wouldn't help, such as a translation that only repeats the reply. */
export function readReplyHelp(parsed: Record<string, unknown>, reply: string): ReplyHelp {
  const translation = text(parsed.replyTranslation);
  const romanized = text(parsed.replyRomanized);
  const suggestions = (Array.isArray(parsed.suggestedReplies) ? parsed.suggestedReplies : [])
    .map(text)
    .filter((line, index, all) => line && line.length <= 240 && all.indexOf(line) === index)
    .slice(0, 2);
  return {
    ...(translation && translation !== reply.trim() ? { replyTranslation: translation } : {}),
    ...(romanized && romanized !== reply.trim() && !/[\p{Script=Han}\p{Script=Arabic}]/u.test(romanized)
      ? { replyRomanized: romanized }
      : {}),
    ...(suggestions.length ? { suggestedReplies: suggestions } : {}),
  };
}
