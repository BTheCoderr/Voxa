/**
 * One free practice for each account, for good. After that the coach needs Voxa Plus.
 * `lib/purchases/plans.ts` shows these numbers in the app.
 */
export const FREE_PRACTICE = {
  /** Includes the recap, so a practice left half done can be continued but never stretched. */
  messages: 12,
  /** A recap uses up the free practice only after this many lines, so a quick look doesn't. */
  minLines: 3,
};

/** Per UTC day. */
export const PLUS_DAILY = { messages: 60, sessions: 20 };

/**
 * Free use is counted for good, on one row in the same tables that count Plus by day. No real day
 * uses this date, and practice from before this rule isn't counted, so everyone gets one.
 */
export const FREE_USAGE_DATE = "1970-01-01";

/** `sessions` is practices finished on the free row, and sessions started on a Plus day. */
export type Usage = { messages: number; sessions: number };
export type Turn = { mode: "practice" | "review"; startsNewSession: boolean };

export const LIMIT_MESSAGES = {
  freeUsed: "You've used your free practice. Get Voxa Plus to keep practicing with the coach.",
  freeEnding: "That's the end of your free practice. Finish the session to see your recap.",
  plus: "You've reached today's Voxa Plus limit. Come back tomorrow to keep practicing.",
};

/** The last reply is kept for the recap, so a long practice can still be reviewed. */
function outOfMessages(limit: number, usage: Usage, turn: Turn): boolean {
  return usage.messages >= (turn.mode === "review" ? limit : limit - 1);
}

export function isFreePracticeOver(usage: Usage, turn: Turn, messageLimit = FREE_PRACTICE.messages): boolean {
  return usage.sessions >= 1 || outOfMessages(messageLimit, usage, turn);
}

export function isPlusDayOver(usage: Usage, turn: Turn, limits = PLUS_DAILY): boolean {
  return outOfMessages(limits.messages, usage, turn) || (turn.startsNewSession && usage.sessions >= limits.sessions);
}
