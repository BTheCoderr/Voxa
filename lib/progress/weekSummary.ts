import type { PracticeWeek } from './practiceWeek';
import { t, tn } from '../i18n/core.ts';

export const WEEKLY_GOALS = [2, 3, 4, 5, 7];

/** Days a week, or null when someone doesn't want a goal. */
export function readWeeklyGoal(raw: string | null): number | null {
  const goal = Number(raw);
  return WEEKLY_GOALS.includes(goal) ? goal : null;
}

export function weeklyGoalLine(goal: number, week: PracticeWeek): string {
  const days = week.days.filter(({ practiced }) => practiced).length;
  if (days >= goal) return t('Goal reached: {days} of {goal} days.', { days, goal });
  return t('{days} of {goal} days so far.', { days, goal });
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
    lines.push(t('Last week: {practices}, {minutes}.', {
        practices: tn(last.sessions, '{count} practice', '{count} practices'),
        minutes: tn(last.minutes, '{count} minute', '{count} minutes'),
      }));
  }
  if (steadier) lines.push(t('Coming up less often: “{phrase}”', { phrase: steadier.targetPhrase }));
  if (again) lines.push(t('Worth another try: “{phrase}”', { phrase: again.targetPhrase }));
  return lines;
}
