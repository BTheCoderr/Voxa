export type Plan = "guest" | "free" | "plus";

/** Per UTC day. `lib/purchases/plans.ts` shows the free and Plus numbers in the app. */
export type CoachLimits = { messages: number; sessions: number };

/** Free covers about one practice and its recap. Guests get the same, and only one practice. */
export const DEFAULT_COACH_LIMITS: Record<Plan, CoachLimits> = {
  guest: { messages: 12, sessions: 5 },
  free: { messages: 12, sessions: 5 },
  plus: { messages: 60, sessions: 20 },
};

export const LIMIT_MESSAGES: Record<Plan, string> = {
  guest: "That's the end of your guest practice. Create an account to keep practicing.",
  free: "You've reached today's free practice limit. Come back tomorrow to keep practicing.",
  plus: "You've reached today's Voxa Plus limit. Come back tomorrow to keep practicing.",
};

/** The last reply of the day is kept for the recap, so a long practice can still be reviewed. */
export function isOverLimit(
  limits: CoachLimits,
  usage: { messages: number; mode: "practice" | "review"; startsNewSession: boolean; sessions: number },
): boolean {
  const messages = usage.mode === "review" ? limits.messages : limits.messages - 1;
  return usage.messages >= messages || (usage.startsNewSession && usage.sessions >= limits.sessions);
}
