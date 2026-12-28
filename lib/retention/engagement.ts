import { daysSinceDayKey, daysSinceIso } from '@/lib/retention/time';

export type {
  EngagementSignals,
  EngagementState,
} from '@/lib/retention/classify';
export {
  classifyEngagement,
  engagementEncouragement,
} from '@/lib/retention/classify';

export function daysSinceLastCompletedPractice(
  lastDay?: string | null,
  lastEndedIso?: string | null,
  now = new Date(),
): number | null {
  if (lastDay) return daysSinceDayKey(lastDay, now);
  return daysSinceIso(lastEndedIso, now);
}