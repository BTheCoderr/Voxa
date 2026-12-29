import type { Scenario } from '@/constants/scenarios';
import { localDayKey } from '@/lib/progress/streak';

function stableDayNumber(key: string): number {
  return key.split('').reduce((total, char) => total + char.charCodeAt(0), 0);
}

export function getDailyMission(scenarios: Scenario[], date = new Date()): Scenario | null {
  if (scenarios.length === 0) return null;
  const index = stableDayNumber(localDayKey(date)) % scenarios.length;
  return scenarios[index] ?? scenarios[0] ?? null;
}

export function wasActiveToday(lastDay?: string | null, date = new Date()): boolean {
  return lastDay === localDayKey(date);
}
