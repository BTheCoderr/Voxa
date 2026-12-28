/**
 * Pure engagement classification (no path aliases) for app + Node unit tests.
 */

export type EngagementState =
  | 'new'
  | 'active'
  | 'building_habit'
  | 'at_risk'
  | 'returning'
  | 'dormant';

export type EngagementSignals = {
  completedSessionCount: number;
  lastCompletedPracticeDay?: string | null;
  streak: number;
  completedEndedAtIso?: string[];
  abandonedSessionsLast14Days?: number;
  firstAppOpenDay?: string | null;
  now?: Date;
};

function localDayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function daysSinceDayKey(value: string | null | undefined, now = new Date()): number | null {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const [, ys, ms, ds] = match;
  const then = new Date(Number(ys), Number(ms) - 1, Number(ds));
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  then.setHours(0, 0, 0, 0);
  return Math.max(0, Math.floor((today.getTime() - then.getTime()) / 86_400_000));
}

function countSessionsInLastDays(endedAtKeys: string[], days: number, now = new Date()): number {
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const cutoff = new Date(today);
  cutoff.setDate(cutoff.getDate() - (days - 1));
  let count = 0;
  for (const key of endedAtKeys) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
    if (!match) continue;
    const [, ys, ms, ds] = match;
    const day = new Date(Number(ys), Number(ms) - 1, Number(ds));
    if (day >= cutoff && day <= today) count += 1;
  }
  return count;
}

export function classifyEngagement(signals: EngagementSignals): EngagementState {
  const now = signals.now ?? new Date();
  const completed = Math.max(0, signals.completedSessionCount);
  const lastDay =
    signals.lastCompletedPracticeDay ??
    (signals.completedEndedAtIso?.[0]
      ? localDayKey(new Date(signals.completedEndedAtIso[0]))
      : null);
  const inactiveDays = daysSinceDayKey(lastDay, now);
  const daysSinceFirstOpen = daysSinceDayKey(signals.firstAppOpenDay, now);
  const endedKeys = (signals.completedEndedAtIso ?? []).map((iso) => localDayKey(new Date(iso)));
  const sessionsLast7Days = countSessionsInLastDays(endedKeys, 7, now);

  if (completed === 0) {
    if (daysSinceFirstOpen !== null && daysSinceFirstOpen >= 14) return 'dormant';
    return 'new';
  }

  if (inactiveDays !== null && inactiveDays >= 14) return 'dormant';
  if (inactiveDays !== null && inactiveDays >= 3 && inactiveDays < 14) return 'returning';

  const streakAtRisk =
    signals.streak > 0 && inactiveDays !== null && inactiveDays >= 1 && inactiveDays <= 2;
  const habitWasStrong =
    signals.streak >= 2 || sessionsLast7Days >= 3 || completed >= 5;
  if (streakAtRisk && habitWasStrong) return 'at_risk';

  if (
    inactiveDays !== null &&
    inactiveDays >= 1 &&
    inactiveDays <= 2 &&
    (signals.abandonedSessionsLast14Days ?? 0) >= 2
  ) {
    return 'at_risk';
  }

  if (signals.streak >= 3 || sessionsLast7Days >= 4) return 'building_habit';

  return 'active';
}

export function engagementEncouragement(state: EngagementState): string {
  switch (state) {
    case 'new':
      return 'Your first real conversation is one tap away.';
    case 'active':
      return 'Small reps today keep tomorrow easier.';
    case 'building_habit':
      return 'You are building a real rhythm — protect it with one focused rep.';
    case 'at_risk':
      return 'One short session today is enough to stay on track.';
    case 'returning':
      return 'No catch-up homework — just pick up with one conversation.';
    case 'dormant':
      return 'Welcome back. One easy rep is a full win today.';
    default:
      return 'Ready when you are.';
  }
}

export function localDayKeyForTests(date = new Date()): string {
  return localDayKey(date);
}