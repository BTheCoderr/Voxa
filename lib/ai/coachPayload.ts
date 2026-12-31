/** Limits for what the app sends to the coach, free of React Native imports so they can be unit tested. */

/** Under the server's 1,500 characters a message, or it refuses the whole request. */
export const COACH_MESSAGE_CHARS = 1400;
/** The server refuses a longer goal, and the next-step text a goal comes from has no limit of its own. */
export const COACH_GOAL_CHARS = 400;
/** What someone can type about their own situation, leaving room for the coach's focus. */
export const SITUATION_CHARS = 200;
/** Enough for the coach to follow the conversation. Older lines would only add cost and waiting. */
const COACH_HISTORY = 16;

export function trimCoachMessages<M extends { content: string }>(messages: readonly M[]): M[] {
  return messages
    .filter((message) => message.content.trim())
    .slice(-COACH_HISTORY)
    .map((message) => ({ ...message, content: message.content.trim().slice(0, COACH_MESSAGE_CHARS) }));
}

/** Joins the person's own situation with the coach's focus. The situation goes first, so it is never cut. */
export function buildSessionGoal(situation?: string, focus?: string): string | undefined {
  const own = situation?.replace(/\s+/g, ' ').trim().slice(0, SITUATION_CHARS);
  const goal = [own ? `The learner is preparing for this: ${own}` : '', focus?.trim() ?? '']
    .filter(Boolean)
    .join(' — ')
    .slice(0, COACH_GOAL_CHARS)
    .trim();
  return goal || undefined;
}
