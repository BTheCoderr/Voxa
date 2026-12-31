/** English help for a Spanish or Mandarin reply. No Deno imports, so it can be unit tested. */

export type ReplyHelp = { replyEnglish?: string; replyPinyin?: string };

/** Room for the translation, so a longer reply isn't cut off in the middle of its JSON. */
export const REPLY_HELP_TOKENS = 512;

/** Only when the app asks, so older versions don't pay for text they never show. */
export function wantsReplyHelp(request: {
  includeEnglish?: boolean;
  learningPath: string;
  mode: string;
}): boolean {
  return request.includeEnglish === true && request.mode === "practice" && request.learningPath !== "business_english";
}

/** The JSON fields that go right after `reply`, and the rules for them. */
export function replyHelpPrompt(learningPath: string): { fields: string; rules: string[] } {
  const mandarin = learningPath === "mandarin";
  return {
    fields: `"replyEnglish":"string",${mandarin ? '"replyPinyin":"string",' : ""}`,
    rules: [
      "- reply stays in the practice language. Never add English to it.",
      "- replyEnglish is a natural English translation of the whole reply and nothing else.",
      ...(mandarin ? ["- replyPinyin is the whole reply in Hanyu Pinyin with tone marks, without characters."] : []),
    ],
  };
}

/** Leaves out anything that wouldn't help, such as a translation that only repeats the reply. */
export function readReplyHelp(parsed: Record<string, unknown>, reply: string): ReplyHelp {
  const english = typeof parsed.replyEnglish === "string" ? parsed.replyEnglish.trim() : "";
  const pinyin = typeof parsed.replyPinyin === "string" ? parsed.replyPinyin.trim() : "";
  const useful = (text: string) => Boolean(text) && text !== reply.trim() && !/\p{Script=Han}/u.test(text);
  return {
    ...(useful(english) ? { replyEnglish: english } : {}),
    ...(useful(pinyin) ? { replyPinyin: pinyin } : {}),
  };
}
