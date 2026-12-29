/** Calendar day in the user's local timezone (`YYYY-MM-DD`). */
export function localDayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function utcDayKey(date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDayKey(value?: string | null): Date | null {
  if (!value) return null;

  const localMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (localMatch) {
    const [, y, m, d] = localMatch;
    return new Date(Number(y), Number(m) - 1, Number(d));
  }

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/** Whole local calendar days between `value` and `now` (0 = same day). */
export function daysSinceDayKey(value?: string | null, now = new Date()): number | null {
  const parsed = parseDayKey(value);
  if (!parsed) return null;

  const today = new Date(now);
  today.setHours(0, 0, 0, 0);

  const then = new Date(parsed);
  then.setHours(0, 0, 0, 0);

  return Math.max(0, Math.floor((today.getTime() - then.getTime()) / 86_400_000));
}

export function daysSinceIso(value?: string | null, now = new Date()): number | null {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return daysSinceDayKey(localDayKey(parsed), now);
}

export function localHourFromIso(iso?: string | null): number | null {
  if (!iso) return null;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.getHours();
}

/** Count completed sessions whose end (or start) falls in the last 7 local days. */
export function countSessionsInLastDays(
  endedAtKeys: string[],
  days: number,
  now = new Date(),
): number {
  const today = parseDayKey(localDayKey(now));
  if (!today) return 0;
  const cutoff = new Date(today);
  cutoff.setDate(cutoff.getDate() - (days - 1));

  let count = 0;
  for (const key of endedAtKeys) {
    const day = parseDayKey(key);
    if (!day) continue;
    if (day >= cutoff && day <= today) count += 1;
  }
  return count;
}