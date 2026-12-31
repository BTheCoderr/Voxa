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

/**
 * An alternative to the one free practice: a free allowance that starts again every UTC day. Off
 * unless FREE_DAILY_PRACTICE_ENABLED=true, because it costs more. See docs/VOXA_PLUS.md first.
 */
export const FREE_DAILY = { messages: 12, practices: 1 };

/** What App Store versions before 1.1.0 have always had. See `_shared/appVersion.ts`. */
export const OLD_APPS_DAILY = { messages: 20, sessions: 5 };
/** Unchanged, and without Plus: those versions have no way to buy it. */
export const OLD_APPS_LIMIT_MESSAGE =
  "You've reached today's free practice limit. Come back tomorrow to keep practicing.";

/** Practices started count, not finished ones, and the last reply isn't kept back: as before. */
export function isOldAppDayOver(usage: Usage, turn: Turn, limits = OLD_APPS_DAILY): boolean {
  return usage.messages >= limits.messages || (turn.startsNewSession && usage.sessions >= limits.sessions);
}

export type FreeAllowance = { kind: "once" | "daily"; messages: number; practices: number };

/** `readInt` returns the setting, or the fallback when it isn't a positive number. */
export function readFreeAllowance(
  getEnv: (name: string) => string | undefined,
  readInt: (name: string, fallback: number) => number,
): FreeAllowance {
  if (getEnv("FREE_DAILY_PRACTICE_ENABLED")?.trim().toLowerCase() === "true") {
    return {
      kind: "daily",
      messages: readInt("FREE_DAILY_MESSAGE_LIMIT", FREE_DAILY.messages),
      practices: readInt("FREE_DAILY_PRACTICE_LIMIT", FREE_DAILY.practices),
    };
  }
  return { kind: "once", messages: readInt("FREE_PRACTICE_MESSAGE_LIMIT", FREE_PRACTICE.messages), practices: 1 };
}

/** `sessions` is practices finished on the free row, and sessions started on a Plus day. */
export type Usage = { messages: number; sessions: number };
export type Turn = { mode: "practice" | "review" | "explain"; startsNewSession: boolean };

export const LIMIT_MESSAGES = {
  freeUsed: "You've used your free practice. Get Voxa Plus to keep practicing with the coach.",
  freeEnding: "That's the end of your free practice. Finish the session to see your recap.",
  freeDailyUsed: "You've used today's free practice. Come back tomorrow, or get Voxa Plus to keep going now.",
  plus: "You've reached today's Voxa Plus limit. Come back tomorrow to keep practicing.",
};

/** The last reply is kept for the recap, so a long practice can still be reviewed. */
function outOfMessages(limit: number, usage: Usage, turn: Turn): boolean {
  return usage.messages >= (turn.mode === "review" ? limit : limit - 1);
}

export function isFreePracticeOver(usage: Usage, turn: Turn, messageLimit = FREE_PRACTICE.messages, practiceLimit = 1): boolean {
  return usage.sessions >= practiceLimit || outOfMessages(messageLimit, usage, turn);
}

export function isPlusDayOver(usage: Usage, turn: Turn, limits = PLUS_DAILY): boolean {
  return outOfMessages(limits.messages, usage, turn) || (turn.startsNewSession && usage.sessions >= limits.sessions);
}
