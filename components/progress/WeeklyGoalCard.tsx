import { useState } from 'react';

import { ChoiceSheet } from '@/components/ui/ChoiceSheet';
import { GlassPanel } from '@/components/ui/GlassPanel';
import { TextLink } from '@/components/ui/TextLink';
import { VoxaText } from '@/components/ui/VoxaText';
import { trackEvent } from '@/lib/analytics/track';
import type { PracticeWeek } from '@/lib/progress/practiceWeek';
import { readWeeklyGoal, WEEKLY_GOALS, weeklyGoalLine } from '@/lib/progress/weekSummary';
import { createOwnedStore } from '@/lib/storage/ownedStore';
import { t, tn } from '@/lib/i18n/core';

const goalStore = createOwnedStore<number | null>('weekly-goal', null, readWeeklyGoal);

const CHOICES = [
  { id: 'none', label: t('No goal') },
  ...WEEKLY_GOALS.map((days) => ({ id: String(days), label: days === 7 ? t('Every day') : tn(days, '{count} day a week', '{count} days a week') })),
];

/** The goal is the learner's own choice, and nothing is lost when a week falls short. */
export function WeeklyGoalCard({ week, summary }: { week: PracticeWeek; summary: string[] }) {
  const goal = goalStore.use();
  const [open, setOpen] = useState(false);

  return (
    <GlassPanel>
      <VoxaText variant="lead">{goal ? weeklyGoalLine(goal, week) : t('Set a weekly goal if it helps you.')}</VoxaText>
      {summary.map((line) => (
        <VoxaText key={line} variant="body">
          {line}
        </VoxaText>
      ))}
      <TextLink label={goal ? t('Change goal') : t('Choose a goal')} onPress={() => setOpen(true)} />
      <ChoiceSheet
        visible={open}
        title={t('Weekly goal')}
        choices={CHOICES}
        value={goal ? String(goal) : 'none'}
        onSelect={(id) => {
          const next = readWeeklyGoal(id);
          trackEvent('weekly_goal_changed', { days: next });
          void goalStore.update(() => next);
        }}
        onClose={() => setOpen(false)}
      />
    </GlassPanel>
  );
}
