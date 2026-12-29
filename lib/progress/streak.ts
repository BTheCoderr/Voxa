/** Calendar day where the person is, as `YYYY-MM-DD`. */
export function localDayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

/**
 * The streak after practicing today. `lastDay` can be ahead of today after flying west, or in rows
 * saved when days were counted in UTC, so a day that is not in the past keeps the streak.
 */
export function nextStreak(streak: number, lastDay: string | null, today = localDayKey()): number {
  if (!lastDay) return 1;
  const gap = daysBetween(lastDay, today);
  if (gap <= 0) return Math.max(streak, 1);
  return gap === 1 ? streak + 1 : 1;
}

/** The streak to show: zero once a whole day has been missed. */
export function currentStreak(streak: number, lastDay: string | null, today = localDayKey()): number {
  return lastDay && daysBetween(lastDay, today) <= 1 ? streak : 0;
}
