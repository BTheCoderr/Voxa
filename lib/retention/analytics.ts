import type { JsonType } from '@posthog/core';

import { trackEvent } from '@/lib/analytics/track';
import type { EngagementState } from '@/lib/retention/engagement';
import {
  ensureFirstOpenRecorded,
  getFirstOpenDay,
  getFirstPracticeDay,
  getTimeToFirstMeaningfulInteractionMs,
  markRetentionMilestoneFired,
  recordFirstPracticeDay,
  wasRetentionMilestoneFired,
} from '@/lib/retention/storage';
import { daysSinceDayKey, localDayKey } from '@/lib/retention/time';

export function trackRetentionEvent(
  name: string,
  properties?: Record<string, JsonType>,
): void {
  trackEvent(name, properties);
}

export async function bootstrapRetentionAnalytics(now = new Date()): Promise<void> {
  const firstOpen = await ensureFirstOpenRecorded(now);
  const daysSinceInstall = daysSinceDayKey(firstOpen, now);

  if (daysSinceInstall !== null) {
    trackRetentionEvent('retention_cohort_day', {
      day_since_install: daysSinceInstall,
    });
  }

  await maybeFireRetentionMilestone('day_1', 1, now);
  await maybeFireRetentionMilestone('day_7', 7, now);
  await maybeFireRetentionMilestone('day_30', 30, now);
}

async function maybeFireRetentionMilestone(
  name: 'day_1' | 'day_7' | 'day_30',
  targetDay: number,
  now: Date,
): Promise<void> {
  const firstOpen = await getFirstOpenDay();
  if (!firstOpen) return;
  const elapsed = daysSinceDayKey(firstOpen, now);
  if (elapsed === null || elapsed < targetDay) return;
  if (await wasRetentionMilestoneFired(name)) return;
  await markRetentionMilestoneFired(name);
  trackRetentionEvent(`retention_${name}`, {
    first_open_day: firstOpen,
    days_since_install: elapsed,
    had_practice: Boolean(await getFirstPracticeDay()),
  });
}

export async function trackEngagementClassification(state: EngagementState): Promise<void> {
  trackRetentionEvent('retention_engagement_classified', { state });
}

export async function trackFirstConversationActivation(args: {
  scenarioId: string;
  mode: 'voice' | 'text';
}): Promise<void> {
  const isFirst = await recordFirstPracticeDay();
  if (!isFirst) return;
  trackRetentionEvent('retention_first_conversation_activation', {
    scenario_id: args.scenarioId,
    mode: args.mode,
    time_to_first_ms: await getTimeToFirstMeaningfulInteractionMs(),
  });
}


export function trackSessionAbandonment(args: {
  scenarioId: string;
  mode: 'voice' | 'text';
  hadTranscript: boolean;
}): void {
  trackRetentionEvent('session_abandoned', {
    scenario_id: args.scenarioId,
    mode: args.mode,
    had_transcript: args.hadTranscript,
  });
}

export function trackComebackConversion(kind: string, scenarioId: string): void {
  trackRetentionEvent('comeback_conversion', { kind, scenario_id: scenarioId });
}

export async function recordMeaningfulInteractionStarted(appLaunchMs: number): Promise<void> {
  const { recordTimeToFirstMeaningfulInteraction } = await import('@/lib/retention/storage');
  const recorded = await recordTimeToFirstMeaningfulInteraction(appLaunchMs);
  if (recorded) {
    trackRetentionEvent('retention_time_to_first_interaction', {
      ms: Math.max(0, Math.round(appLaunchMs)),
    });
  }
}

export function trackPracticeCompletedRetention(args: {
  scenarioId: string;
  mode: 'voice' | 'text';
  source?: string;
}): void {
  trackRetentionEvent('retention_practice_completed', {
    scenario_id: args.scenarioId,
    mode: args.mode,
    source: args.source ?? null,
  });
  void import('@/lib/retention/reminders').then((m) => m.recordPracticeAfterReminder());
}

export async function onAppForegroundRetentionCheck(now = new Date()): Promise<void> {
  const firstPractice = await getFirstPracticeDay();
  if (!firstPractice) return;
  const daysSinceFirstPractice = daysSinceDayKey(firstPractice, now);
  trackRetentionEvent('retention_active_user_check', {
    day_key: localDayKey(now),
    days_since_first_practice: daysSinceFirstPractice,
  });
}