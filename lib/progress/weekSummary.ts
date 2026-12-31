import type { PracticeWeek } from './practiceWeek';

export const WEEKLY_GOALS = [2, 3, 4, 5, 7];

/** Days a week, or null when someone doesn't want a goal. */
export function readWeeklyGoal(raw: string | null): number | null {
  const goal = Number(raw);
  return WEEKLY_GOALS.includes(goal) ? goal : null;
}

export function weeklyGoalLine(goal: number, week: PracticeWeek): string {
  const days = week.days.filter(({ practiced }) => practiced).length;
  if (days >= goal) return `Goal reached: ${days} of ${goal} days.`;
  return `${days} of ${goal} days so far.`;
}

type Pattern = { status: string; targetPhrase: string };

/**
 * What changed, from finished practices and corrections only. A quiet week is described, never
 * scolded, and nothing is called an improvement unless a correction really stopped coming back.
 */
export function buildWeekSummary(week: PracticeWeek, last: PracticeWeek | null, patterns: Pattern[]): string[] {
  const steadier = patterns.find(({ status }) => status === 'mastered' || status === 'improving');
  const again = patterns.find(({ status }) => status === 'recurring');
  const lines: string[] = [];
  if (last && last.sessions > 0) {
    lines.push(`Last week: ${last.sessions} ${last.sessions === 1 ? 'practice' : 'practices'}, ${last.minutes} ${last.minutes === 1 ? 'minute' : 'minutes'}.`);
  }
  if (steadier) lines.push(`Coming up less often: “${steadier.targetPhrase}”`);
  if (again) lines.push(`Worth another try: “${again.targetPhrase}”`);
  return lines;
}
