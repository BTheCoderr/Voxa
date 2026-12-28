import { Redirect, router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ComebackNudgeCard } from '@/components/practice/ComebackNudgeCard';
import { PracticeCard } from '@/components/practice/PracticeCard';
import { ResumePracticeRow } from '@/components/retention/ResumePracticeRow';
import { GradientBackground } from '@/components/ui/GradientBackground';
import { VoxaText } from '@/components/ui/VoxaText';
import { SCENARIOS } from '@/constants/scenarios';
import { colors, spacing } from '@/constants/theme';
import { buildAdaptiveHomeContent } from '@/lib/retention/adaptiveHome';
import { buildBehaviorProfile } from '@/lib/retention/behavior';
import type { EngagementState, EngagementSignals } from '@/lib/retention/classify';
import { engagementEncouragement } from '@/lib/retention/classify';
import {
  getDevEngagementOverride,
  setDevEngagementOverride,
  type UnfinishedPractice,
} from '@/lib/retention/storage';

const STATES: EngagementState[] = [
  'new',
  'active',
  'building_habit',
  'at_risk',
  'returning',
  'dormant',
];

const SAMPLE_SIGNALS: Record<EngagementState, EngagementSignals> = {
  new: { completedSessionCount: 0, streak: 0, firstAppOpenDay: '2026-12-25' },
  active: {
    completedSessionCount: 6,
    streak: 2,
    lastCompletedPracticeDay: '2026-12-27',
    completedEndedAtIso: ['2026-12-27T18:00:00'],
  },
  building_habit: {
    completedSessionCount: 12,
    streak: 5,
    lastCompletedPracticeDay: '2026-12-27',
    completedEndedAtIso: ['2026-12-27T12:00:00', '2026-12-26T12:00:00'],
  },
  at_risk: {
    completedSessionCount: 10,
    streak: 4,
    lastCompletedPracticeDay: '2026-12-25',
    completedEndedAtIso: ['2026-12-25T12:00:00'],
    abandonedSessionsLast14Days: 2,
  },
  returning: {
    completedSessionCount: 8,
    streak: 0,
    lastCompletedPracticeDay: '2026-12-20',
    completedEndedAtIso: ['2026-12-20T12:00:00'],
  },
  dormant: {
    completedSessionCount: 4,
    streak: 0,
    lastCompletedPracticeDay: '2026-11-20',
    completedEndedAtIso: ['2026-11-20T12:00:00'],
  },
};

const SAMPLE_UNFINISHED: UnfinishedPractice = {
  scenarioId: 'job_interview',
  scenarioTitle: 'Job interview',
  mode: 'text',
  startedAt: new Date().toISOString(),
};

export default function RetentionPreviewScreen() {
  if (!__DEV__) {
    return <Redirect href="/(app)/(tabs)" />;
  }

  const insets = useSafeAreaInsets();
  const [selected, setSelected] = useState<EngagementState>('returning');

  const loadOverride = useCallback(async () => {
    const override = await getDevEngagementOverride();
    if (override) setSelected(override);
  }, []);

  useEffect(() => {
    void loadOverride();
  }, [loadOverride]);

  const preview = buildAdaptiveHomeContent({
    engagementSignals: SAMPLE_SIGNALS[selected],
    engagementOverride: selected,
    behavior: buildBehaviorProfile({
      history: [],
      difficultyLevel: 'intermediate',
      daysSinceLastCompleted: 3,
      incompleteWeeklyPlanCount: 2,
    }),
    scenarios: SCENARIOS.filter((s) => s.languages.includes('english_business')),
    language: 'english_business',
    weeklyPlan: null,
    personalizedMission: null,
    unfinished: selected === 'at_risk' ? SAMPLE_UNFINISHED : null,
    streak: SAMPLE_SIGNALS[selected].streak ?? 0,
    lastActivityDay: SAMPLE_SIGNALS[selected].lastCompletedPracticeDay,
    now: new Date('2026-12-27T15:00:00'),
  });

  return (
    <GradientBackground>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.xl },
        ]}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <VoxaText variant="caption" style={styles.back}>
            ← Back
          </VoxaText>
        </Pressable>
        <VoxaText variant="hero">Adaptive home preview</VoxaText>
        <VoxaText variant="body">Development only — simulates engagement states without backend calls.</VoxaText>

        <View style={styles.chips}>
          {STATES.map((state) => (
            <Pressable
              key={state}
              accessibilityRole="button"
              onPress={() => {
                setSelected(state);
                void setDevEngagementOverride(state);
              }}
              style={[styles.chip, selected === state && styles.chipActive]}>
              <VoxaText variant="caption" style={selected === state ? styles.chipTextActive : styles.chipText}>
                {state.replace('_', ' ')}
              </VoxaText>
            </Pressable>
          ))}
        </View>

        <VoxaText variant="lead" style={styles.encourage}>
          {engagementEncouragement(selected)}
        </VoxaText>
        <VoxaText variant="caption">Classified: {preview.engagement}</VoxaText>

        {preview.unfinished ? (
          <ResumePracticeRow
            unfinished={preview.unfinished}
            onResume={() => undefined}
            onDismiss={() => undefined}
          />
        ) : null}

        {preview.comebackNudge ? (
          <ComebackNudgeCard nudge={preview.comebackNudge} onStart={() => undefined} onDismiss={() => undefined} />
        ) : null}

        {preview.recommendation ? (
          <PracticeCard
            title={preview.recommendation.title}
            meta={`${preview.recommendation.durationMin} min · ${preview.recommendation.source.replace(/_/g, ' ')}`}
            onStart={() => undefined}
          />
        ) : null}
      </ScrollView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  scroll: {
    paddingHorizontal: spacing.xl,
    gap: spacing.md,
  },
  back: {
    color: colors.grape,
    fontWeight: '700',
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    borderRadius: 999,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  chipActive: {
    backgroundColor: colors.lavender,
    borderColor: colors.grape,
  },
  chipText: {
    color: colors.plum,
  },
  chipTextActive: {
    color: colors.plum,
    fontWeight: '700',
  },
  encourage: {
    marginTop: spacing.md,
    color: colors.plum,
  },
});