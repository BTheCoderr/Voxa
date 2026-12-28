import type { ScenarioId } from '@/constants/scenarios';
import type { ConversationHistoryItem } from '@/lib/db/conversations';
import type { UserLevel } from '@/lib/realtime/types';
import { localDayKey, localHourFromIso } from '@/lib/retention/time';

export type ScenarioAffinity = {
  scenarioId: ScenarioId;
  title: string;
  count: number;
};

export type BehaviorProfile = {
  preferredPracticeHour: number | null;
  sessionCompletionRate: number | null;
  topScenarios: ScenarioAffinity[];
  difficultyLevel: UserLevel;
  daysSinceLastCompleted: number | null;
  abandonedSessionsRecent: number;
  incompleteWeeklyPlanCount: number;
};

function medianHour(hours: number[]): number | null {
  if (hours.length === 0) return null;
  const sorted = [...hours].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? null;
}

export function buildBehaviorProfile(args: {
  history: ConversationHistoryItem[];
  difficultyLevel: UserLevel;
  daysSinceLastCompleted: number | null;
  incompleteWeeklyPlanCount?: number;
  now?: Date;
}): BehaviorProfile {
  const now = args.now ?? new Date();
  const recent = args.history.filter((row) => {
    const started = new Date(row.started_at);
    if (Number.isNaN(started.getTime())) return false;
    const ageMs = now.getTime() - started.getTime();
    return ageMs <= 14 * 86_400_000;
  });

  const completed = recent.filter((row) => row.status === 'completed');
  const abandoned = recent.filter((row) => row.status === 'active' || row.status === 'aborted');
  const denominator = completed.length + abandoned.length;
  const sessionCompletionRate =
    denominator > 0 ? completed.length / denominator : null;

  const practiceHours = completed
    .map((row) => localHourFromIso(row.ended_at ?? row.started_at))
    .filter((h): h is number => h !== null);
  const preferredPracticeHour = medianHour(practiceHours);

  const scenarioCounts = new Map<string, ScenarioAffinity>();
  for (const row of completed) {
    const existing = scenarioCounts.get(row.scenario_id);
    if (existing) {
      existing.count += 1;
    } else {
      scenarioCounts.set(row.scenario_id, {
        scenarioId: row.scenario_id as ScenarioId,
        title: row.scenario_title,
        count: 1,
      });
    }
  }

  const topScenarios = [...scenarioCounts.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, 3);

  return {
    preferredPracticeHour,
    sessionCompletionRate,
    topScenarios,
    difficultyLevel: args.difficultyLevel,
    daysSinceLastCompleted: args.daysSinceLastCompleted,
    abandonedSessionsRecent: abandoned.length,
    incompleteWeeklyPlanCount: args.incompleteWeeklyPlanCount ?? 0,
  };
}

export function pickScenarioFromBehavior(
  topScenarios: ScenarioAffinity[],
  fallbackScenarioId: ScenarioId | null,
): ScenarioId | null {
  return topScenarios[0]?.scenarioId ?? fallbackScenarioId;
}

export function completionRateLabel(rate: number | null): string | null {
  if (rate === null) return null;
  const pct = Math.round(rate * 100);
  if (pct >= 85) return 'You usually finish what you start.';
  if (pct <= 55) return 'Short reps count — finish one today.';
  return null;
}

export function lastActivityDayFromHistory(
  history: ConversationHistoryItem[],
): string | null {
  const completed = history.find((row) => row.status === 'completed');
  if (!completed) return null;
  const ended = completed.ended_at ?? completed.started_at;
  return localDayKey(new Date(ended));
}