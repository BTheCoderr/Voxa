/** Replies a guest gets per UTC day: enough for one practice and its recap. */
export const DEFAULT_GUEST_DAILY_MESSAGE_LIMIT = 12;

export const GUEST_LIMIT_MESSAGE =
  "That's the end of your guest practice. Create an account to keep practicing.";

/**
 * Guest accounts cost nothing to create, so they get a smaller share of the AI allowance. The last
 * reply is kept for the recap, so a long practice can still be reviewed.
 */
export function messageLimitFor(input: {
  isGuest: boolean;
  mode: "practice" | "review";
  accountLimit: number;
  guestLimit: number;
}): number {
  if (!input.isGuest) return input.accountLimit;
  const limit = Math.min(input.accountLimit, input.guestLimit);
  return input.mode === "review" ? limit : limit - 1;
}
