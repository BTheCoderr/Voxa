import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BrandHeader } from '@/components/brand/BrandHeader';
import { ComebackNudgeCard } from '@/components/practice/ComebackNudgeCard';
import { PracticeCard } from '@/components/practice/PracticeCard';
import { ResumePracticeRow } from '@/components/retention/ResumePracticeRow';
import { GradientBackground } from '@/components/ui/GradientBackground';
import { ScreenLoading } from '@/components/ui/ScreenStates';
import { VoxaButton } from '@/components/ui/VoxaButton';
import { VoxaText } from '@/components/ui/VoxaText';
import { SCENARIOS, type LaunchLanguage, type ScenarioId } from '@/constants/scenarios';
import { colors, spacing } from '@/constants/theme';
import { trackEvent } from '@/lib/analytics/track';
import { openScenarioPractice, openScenarioPracticeByMode } from '@/lib/ai/openPractice';
import { useAuth } from '@/lib/auth/AuthContext';
import { getConversationHistory, getRecentReviewedConversations } from '@/lib/db/conversations';
import { DEFAULT_LAUNCH_LANGUAGE, launchLanguageLabel } from '@/lib/learningPath/display';
import { getPreferredLanguage, getPreferredLevel } from '@/lib/preferences/storage';
import {
  buildMissionFromCoachMemory,
  loadPersonalizedMission,
  type PersonalizedMission,
} from '@/lib/practice/coachPlan';
import {
  dismissComebackNudgeToday,
  isComebackNudgeDismissedToday,
  type ComebackNudge,
} from '@/lib/practice/comeback';
import { buildAdaptiveHomeContent, type AdaptiveDailyRecommendation } from '@/lib/retention/adaptiveHome';
import { trackComebackConversion, trackEngagementClassification } from '@/lib/retention/analytics';
import { buildBehaviorProfile, lastActivityDayFromHistory } from '@/lib/retention/behavior';
import type { EngagementSignals } from '@/lib/retention/engagement';
import { daysSinceDayKey } from '@/lib/retention/time';
import { isInAppNudgesEnabled } from '@/lib/retention/storage';
import {
  clearUnfinishedPractice,
  getDevEngagementOverride,
  getFirstOpenDay,
  getUnfinishedPractice,
  type UnfinishedPractice,
} from '@/lib/retention/storage';
import { syncPracticeReminders } from '@/lib/retention/reminders';
import { buildLearnerCoachMemory } from '@/lib/progress/coachMemory';
import { loadWeeklyCoachPlan, type WeeklyCoachPlan } from '@/lib/progress/weeklyCoachPlan';
import { useProgress } from '@/lib/progress/useProgress';
import { toApiLearningPath } from '@/lib/realtime/learningPath';
import { supabase } from '@/lib/supabase/client';

function mapRecommendationSource(
  source: AdaptiveDailyRecommendation['source'],
): 'daily_mission' | 'coach_recommendation' | 'home_empty' {
  if (source === 'coach_recommendation' || source === 'unfinished_plan') {
    return 'coach_recommendation';
  }
  if (source === 'daily_mission' || source === 'behavior_affinity' || source === 'comeback_challenge') {
    return 'daily_mission';
  }
  return 'home_empty';
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { progress, progressHydrated, refresh } = useProgress();
  const [language, setLanguage] = useState<LaunchLanguage | null | undefined>(undefined);
  const [, setPersonalizedMission] = useState<PersonalizedMission | null>(null);
  const [visibleComebackNudge, setVisibleComebackNudge] = useState<ComebackNudge | null>(null);
  const [lastPhrase, setLastPhrase] = useState<string | null>(null);
  const [lastConversationId, setLastConversationId] = useState<string | null>(null);
  const [encouragement, setEncouragement] = useState<string | null>(null);
  const [completionHint, setCompletionHint] = useState<string | null>(null);
  const [recommendation, setRecommendation] = useState<AdaptiveDailyRecommendation | null>(null);
  const [unfinished, setUnfinished] = useState<UnfinishedPractice | null>(null);

  useFocusEffect(
    useCallback(() => {
      void (async () => {
        const [stored, localPlan, nudgesEnabled, unfinishedLocal, devOverride, firstOpenDay] =
          await Promise.all([
            getPreferredLanguage(),
            loadPersonalizedMission(),
            isInAppNudgesEnabled(),
            getUnfinishedPractice(),
            getDevEngagementOverride(),
            getFirstOpenDay(),
          ]);
        const selectedLanguage = stored ?? DEFAULT_LAUNCH_LANGUAGE;
        let resolvedPlan = localPlan;
        let nextPhrase: string | null = null;
        let nextConversationId: string | null = null;
        let loadedWeeklyPlan: WeeklyCoachPlan | null = null;
        if (user) {
          try {
            const learningPath = toApiLearningPath(selectedLanguage);
            const [rows, weekly, rowsHistory, level] = await Promise.all([
              getRecentReviewedConversations(supabase, user.id, learningPath, 10),
              loadWeeklyCoachPlan(supabase, user.id, learningPath),
              getConversationHistory(supabase, user.id, 24),
              getPreferredLevel(selectedLanguage),
            ]);
            if (!resolvedPlan) {
              resolvedPlan = buildMissionFromCoachMemory(buildLearnerCoachMemory(rows));
            }
            loadedWeeklyPlan = weekly;
            const latest = rowsHistory.find((item) => item.status === 'completed');
            if (latest) {
              nextConversationId = latest.id;
              nextPhrase = latest.summary?.trim() || latest.scenario_title;
            }

            const completed = rowsHistory.filter((row) => row.status === 'completed');
            const lastDay = progress?.lastDay ?? lastActivityDayFromHistory(rowsHistory);

            const signals: EngagementSignals = {
              completedSessionCount: completed.length,
              lastCompletedPracticeDay: lastDay,
              streak: progress?.streak ?? 0,
              completedEndedAtIso: completed.map((row) => row.ended_at ?? row.started_at),
              abandonedSessionsLast14Days: rowsHistory.filter(
                (row) => row.status === 'active' || row.status === 'aborted',
              ).length,
              firstAppOpenDay: firstOpenDay,
            };

            const behavior = buildBehaviorProfile({
              history: rowsHistory,
              difficultyLevel: level,
              daysSinceLastCompleted: daysSinceDayKey(lastDay),
              incompleteWeeklyPlanCount:
                loadedWeeklyPlan?.items.filter((item) => !item.completed).length ?? 0,
            });

            const filtered = SCENARIOS.filter((scenario) =>
              scenario.languages.includes(selectedLanguage),
            );

            const adaptive = buildAdaptiveHomeContent({
              engagementSignals: signals,
              engagementOverride: devOverride,
              behavior,
              scenarios: filtered,
              language: selectedLanguage,
              weeklyPlan: loadedWeeklyPlan,
              personalizedMission: resolvedPlan,
              unfinished: unfinishedLocal,
              streak: progress?.streak ?? 0,
              lastActivityDay: progress?.lastDay ?? lastActivityDayFromHistory(rowsHistory),
            });

            setEncouragement(adaptive.encouragement);
            setCompletionHint(adaptive.completionHint);
            setRecommendation(adaptive.recommendation);
            setUnfinished(adaptive.unfinished);
            void trackEngagementClassification(adaptive.engagement);
            void syncPracticeReminders(adaptive.engagement);

            if (!nudgesEnabled || !adaptive.comebackNudge) {
              setVisibleComebackNudge(null);
            } else {
              const dismissed = await isComebackNudgeDismissedToday(adaptive.comebackNudge);
              setVisibleComebackNudge(dismissed ? null : adaptive.comebackNudge);
            }
          } catch (error) {
            console.warn('loadHomeCoaching', error);
          }
        } else {
          const filtered = SCENARIOS.filter((scenario) =>
            scenario.languages.includes(selectedLanguage),
          );
          const adaptive = buildAdaptiveHomeContent({
            engagementSignals: {
              completedSessionCount: progress?.lastDay ? 1 : 0,
              lastCompletedPracticeDay: progress?.lastDay ?? null,
              streak: progress?.streak ?? 0,
              firstAppOpenDay: firstOpenDay,
            },
            engagementOverride: devOverride,
            behavior: buildBehaviorProfile({
              history: [],
              difficultyLevel: 'intermediate',
              daysSinceLastCompleted: null,
            }),
            scenarios: filtered,
            language: selectedLanguage,
            weeklyPlan: null,
            personalizedMission: resolvedPlan,
            unfinished: unfinishedLocal,
            streak: progress?.streak ?? 0,
            lastActivityDay: progress?.lastDay ?? null,
          });
          setEncouragement(adaptive.encouragement);
          setCompletionHint(adaptive.completionHint);
          setRecommendation(adaptive.recommendation);
          setUnfinished(adaptive.unfinished);
          setVisibleComebackNudge(null);
        }

        setLanguage(selectedLanguage);
        setPersonalizedMission(resolvedPlan);
        setLastPhrase(nextPhrase);
        setLastConversationId(nextConversationId);
        await refresh();
      })();
    }, [progress?.lastDay, progress?.streak, refresh, user]),
  );

  const effectiveLanguage = language ?? DEFAULT_LAUNCH_LANGUAGE;

  const startScenario = useCallback(
    (
      scenarioId: ScenarioId,
      source: 'daily_mission' | 'coach_recommendation' | 'home_empty',
      opts?: { focus?: string; mission?: string },
    ) => {
      openScenarioPractice(scenarioId, effectiveLanguage, opts, source);
    },
    [effectiveLanguage],
  );

  const startRecommendation = useCallback(() => {
    if (!recommendation) return;
    startScenario(recommendation.scenarioId, mapRecommendationSource(recommendation.source), {
      focus: recommendation.focus,
      mission: recommendation.mission,
    });
  }, [recommendation, startScenario]);

  const resumeUnfinished = useCallback(() => {
    if (!unfinished) return;
    const scenarioId = unfinished.scenarioId as ScenarioId;
    trackEvent('practice_started', {
      scenario_id: scenarioId,
      mode: unfinished.mode,
      source: 'resume_unfinished',
    });
    openScenarioPracticeByMode(
      unfinished.mode,
      scenarioId,
      effectiveLanguage,
      {},
      'push',
    );
  }, [effectiveLanguage, unfinished]);

  if (language === undefined || !progressHydrated) {
    return <ScreenLoading message="Preparing your practice…" />;
  }

  const greetingName = user?.email?.split('@')[0]?.trim();

  return (
    <GradientBackground>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.xxl },
        ]}
        showsVerticalScrollIndicator={false}>
        <BrandHeader />
        <VoxaText variant="hero">{greetingName ? `Hi, ${greetingName}` : 'Hi there'}</VoxaText>
        {encouragement ? (
          <VoxaText variant="body" style={styles.encouragement}>
            {encouragement}
          </VoxaText>
        ) : null}
        {completionHint ? (
          <VoxaText variant="caption" style={styles.completionHint}>
            {completionHint}
          </VoxaText>
        ) : null}

        {unfinished ? (
          <ResumePracticeRow
            unfinished={unfinished}
            onResume={resumeUnfinished}
            onDismiss={() => {
              void clearUnfinishedPractice();
              setUnfinished(null);
            }}
          />
        ) : null}

        {visibleComebackNudge ? (
          <View style={styles.nudge}>
            <ComebackNudgeCard
              nudge={visibleComebackNudge}
              onStart={() => {
                trackEvent('comeback_nudge_started', {
                  kind: visibleComebackNudge.kind,
                  scenario_id: visibleComebackNudge.scenarioId,
                  week_key: visibleComebackNudge.weekKey,
                  learning_path: effectiveLanguage,
                });
                trackComebackConversion(
                  visibleComebackNudge.kind,
                  visibleComebackNudge.scenarioId,
                );
                openScenarioPractice(
                  visibleComebackNudge.scenarioId,
                  effectiveLanguage,
                  {
                    focus: visibleComebackNudge.focus,
                    mission: visibleComebackNudge.mission,
                  },
                  'comeback_nudge',
                );
              }}
              onDismiss={() => {
                trackEvent('comeback_nudge_dismissed', {
                  kind: visibleComebackNudge.kind,
                  week_key: visibleComebackNudge.weekKey,
                  learning_path: effectiveLanguage,
                });
                void dismissComebackNudgeToday(visibleComebackNudge);
                setVisibleComebackNudge(null);
              }}
            />
          </View>
        ) : null}

        <VoxaText variant="title" style={styles.section}>
          Today’s practice
        </VoxaText>

        {recommendation ? (
          <PracticeCard
            title={recommendation.title}
            meta={`${recommendation.durationMin} min · ${launchLanguageLabel(effectiveLanguage)}`}
            onStart={startRecommendation}
          />
        ) : (
          <VoxaButton title="Choose a conversation" onPress={() => router.push('/(app)/(tabs)/library')} />
        )}

        {lastPhrase ? (
          <View style={styles.lastTime}>
            <VoxaText variant="title">Last time</VoxaText>
            <VoxaText variant="body">{lastPhrase}</VoxaText>
            {lastConversationId ? (
              <Pressable
                accessibilityRole="button"
                onPress={() =>
                  router.push({
                    pathname: '/(app)/history/[conversationId]',
                    params: { conversationId: lastConversationId },
                  })
                }
                style={styles.reviewRow}>
                <VoxaText variant="lead" style={styles.reviewLabel}>
                  Review session
                </VoxaText>
                <VoxaText variant="lead">›</VoxaText>
              </Pressable>
            ) : null}
          </View>
        ) : (
          <View style={styles.lastTime}>
            <VoxaText variant="title">Ready when you are</VoxaText>
            <VoxaText variant="body">
              Pick a conversation and start speaking or typing. Your first session can begin in under a minute.
            </VoxaText>
            <VoxaButton
              title="Open library"
              variant="ghost"
              onPress={() => router.push('/(app)/(tabs)/library')}
            />
          </View>
        )}
      </ScrollView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  scroll: {
    paddingHorizontal: spacing.xl,
    gap: spacing.md,
  },
  encouragement: {
    color: colors.grape,
  },
  completionHint: {
    opacity: 0.85,
  },
  section: {
    marginTop: spacing.lg,
  },
  nudge: {
    marginTop: spacing.md,
  },
  lastTime: {
    marginTop: spacing.xl,
    gap: spacing.sm,
  },
  reviewRow: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  reviewLabel: {
    fontWeight: '700',
    color: colors.plum,
  },
});