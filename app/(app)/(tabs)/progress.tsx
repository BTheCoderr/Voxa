import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AdaptiveDifficultyCard } from '@/components/progress/AdaptiveDifficultyCard';
import { CoachMemoryCard } from '@/components/progress/CoachMemoryCard';
import { CorrectionMasterySnapshot } from '@/components/progress/CorrectionMasterySnapshot';
import { PracticeWeekCard } from '@/components/progress/PracticeWeekCard';
import { WeeklyGoalCard } from '@/components/progress/WeeklyGoalCard';
import { ProgressTrendsSnapshot } from '@/components/progress/ProgressTrendsSnapshot';
import { WeeklyCoachPlanCard } from '@/components/progress/WeeklyCoachPlanCard';
import { scenarioIcon } from '@/components/scenario/scenarioIcons';
import { BetaDisclaimer } from '@/components/ui/BetaDisclaimer';
import { BrandHeader } from '@/components/ui/BrandHeader';
import { GlassPanel } from '@/components/ui/GlassPanel';
import { GradientBackground } from '@/components/ui/GradientBackground';
import { ScreenLoading } from '@/components/ui/ScreenStates';
import { SettingRow } from '@/components/ui/SettingRow';
import { VoxaButton } from '@/components/ui/VoxaButton';
import { VoxaText } from '@/components/ui/VoxaText';
import type { LaunchLanguage, ScenarioId } from '@/constants/scenarios';
import { palette, radii, spacing } from '@/constants/theme';
import { openScenarioPractice } from '@/lib/ai/openPractice';
import { useAuth } from '@/lib/auth/AuthContext';
import {
  getAdaptiveDifficultyData,
  getCompletedSessionTimes,
  getConversationHistory,
  getCorrectionMasteryData,
  getProgressTrendData,
  getRecentReviewedConversations,
  type AdaptiveDifficultyData,
  type ConversationHistoryItem,
} from '@/lib/db/conversations';
import { DEFAULT_LAUNCH_LANGUAGE, launchLanguageLabel } from '@/lib/learningPath/display';
import {
  getPreferredLanguage,
  getPreferredLevel,
  setPreferredLevel,
} from '@/lib/preferences/storage';
import {
  buildDifficultyRecommendation,
  type DifficultyRecommendation,
} from '@/lib/progress/adaptiveDifficulty';
import { buildLearnerCoachMemory, type LearnerCoachMemory } from '@/lib/progress/coachMemory';
import {
  buildCorrectionMastery,
  type CorrectionMasterySummary,
} from '@/lib/progress/correctionMastery';
import { getCoachLevel } from '@/lib/progress/levels';
import { buildPracticeWeek, type PracticeWeek } from '@/lib/progress/practiceWeek';
import {
  buildProgressTrends,
  type ProgressTrendSummary,
} from '@/lib/progress/progressTrends';
import {
  getLocalWeekBounds,
  loadWeeklyCoachPlan,
  type WeeklyCoachPlan,
  type WeeklyCoachPlanItem,
} from '@/lib/progress/weeklyCoachPlan';
import { toApiLearningPath } from '@/lib/realtime/learningPath';
import { supabase } from '@/lib/supabase/client';
import { buildWeekSummary } from '@/lib/progress/weekSummary';
import { useProgress } from '@/lib/progress/useProgress';
import type { UserLevel } from '@/lib/realtime/types';
import { t, tn } from '@/lib/i18n/core';
import { useScreenReady } from '@/lib/perf/perf';

export default function ProgressScreen() {
  const insets = useSafeAreaInsets();
  const userId = useAuth().user?.id;
  const { progress, progressHydrated } = useProgress();
  const [coachMemory, setCoachMemory] = useState<LearnerCoachMemory | null>(null);
  const [correctionMastery, setCorrectionMastery] =
    useState<CorrectionMasterySummary | null>(null);
  const [weeklyPlan, setWeeklyPlan] = useState<WeeklyCoachPlan | null>(null);
  const [adaptiveData, setAdaptiveData] = useState<AdaptiveDifficultyData | null>(null);
  const [difficultyRecommendation, setDifficultyRecommendation] =
    useState<DifficultyRecommendation | null>(null);
  const [practiceLevel, setPracticeLevelState] = useState<UserLevel>('intermediate');
  const [progressTrends, setProgressTrends] = useState<ProgressTrendSummary | null>(null);
  const [memoryLanguage, setMemoryLanguage] = useState<LaunchLanguage>(DEFAULT_LAUNCH_LANGUAGE);

  const [practiceWeek, setPracticeWeek] = useState<PracticeWeek | null>(null);
  const [lastWeek, setLastWeek] = useState<PracticeWeek | null>(null);
  const [recentSessions, setRecentSessions] = useState<ConversationHistoryItem[]>([]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      if (!userId) {
        setPracticeWeek(null);
        setRecentSessions([]);
        return;
      }

      void (async () => {
        try {
          const { start, end } = getLocalWeekBounds();
          const lastStart = new Date(start);
          lastStart.setDate(lastStart.getDate() - 7);
          const [times, lastTimes, history] = await Promise.all([
            getCompletedSessionTimes(supabase, userId, start.toISOString(), end.toISOString()),
            getCompletedSessionTimes(supabase, userId, lastStart.toISOString(), start.toISOString()),
            getConversationHistory(supabase, userId, 12),
          ]);
          if (!active) return;
          setPracticeWeek(buildPracticeWeek(times, start));
          setLastWeek(buildPracticeWeek(lastTimes, lastStart));
          setRecentSessions(history.filter((item) => item.status === 'completed').slice(0, 3));
        } catch (error) {
          console.warn('loadPracticeWeek', error);
        }
      })();

      return () => {
        active = false;
      };
    }, [userId]),
  );

  useFocusEffect(
    useCallback(() => {
      let active = true;

      void (async () => {
        if (!userId) {
          if (active) {
            setCoachMemory(null);
            setCorrectionMastery(null);
            setWeeklyPlan(null);
            setAdaptiveData(null);
            setDifficultyRecommendation(null);
            setProgressTrends(null);
          }
          return;
        }

        try {
          const storedLanguage = (await getPreferredLanguage()) ?? DEFAULT_LAUNCH_LANGUAGE;
          const selectedLevel = await getPreferredLevel(storedLanguage);
          const learningPath = toApiLearningPath(storedLanguage);
          const [rows, masteryData, loadedWeeklyPlan, loadedAdaptiveData, loadedTrendData] = await Promise.all([
            getRecentReviewedConversations(
              supabase,
              userId,
              learningPath,
              10,
            ),
            getCorrectionMasteryData(
              supabase,
              userId,
              learningPath,
              30,
            ),
            loadWeeklyCoachPlan(
              supabase,
              userId,
              learningPath,
            ),
            getAdaptiveDifficultyData(
              supabase,
              userId,
              learningPath,
              8,
            ),
            getProgressTrendData(
              supabase,
              userId,
              learningPath,
              10,
            ),
          ]);
          if (!active) return;
          setMemoryLanguage(storedLanguage);
          setPracticeLevelState(selectedLevel);
          setCoachMemory(buildLearnerCoachMemory(rows));
          setCorrectionMastery(buildCorrectionMastery(masteryData));
          setWeeklyPlan(loadedWeeklyPlan);
          setAdaptiveData(loadedAdaptiveData);
          setDifficultyRecommendation(
            buildDifficultyRecommendation(loadedAdaptiveData, selectedLevel),
          );
          setProgressTrends(buildProgressTrends(loadedTrendData));
        } catch (error) {
          console.warn('loadProgressCoaching', error);
          if (active) {
            setCoachMemory(null);
            setCorrectionMastery(null);
            setWeeklyPlan(null);
            setAdaptiveData(null);
            setDifficultyRecommendation(null);
            setProgressTrends(null);
          }
        }
      })();

      return () => {
        active = false;
      };
    }, [userId]),
  );

  useScreenReady('progress', progressHydrated);

  if (!progressHydrated) {
    return <ScreenLoading message={t('Loading progress…')} />;
  }

  const xp = progress?.xp ?? 0;
  const streak = progress?.streak ?? 0;
  const level = getCoachLevel(xp);
  const progressWidth = `${Math.round(level.progress * 100)}%` as `${number}%`;

  return (
    <GradientBackground>
      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.xxl },
        ]}
        showsVerticalScrollIndicator={false}>
        <BrandHeader />
        <VoxaText variant="hero" accessibilityRole="header" style={styles.headline}>{t('Your progress')}</VoxaText>

        {userId && practiceWeek ? (
          <>
            <VoxaText variant="lead" style={styles.weekTitle}>{t('This week')}</VoxaText>
            <PracticeWeekCard week={practiceWeek} />
            <View style={styles.goal}>
              <WeeklyGoalCard
                week={practiceWeek}
                summary={buildWeekSummary(practiceWeek, lastWeek, correctionMastery?.patterns ?? [])}
              />
            </View>
          </>
        ) : null}

        {userId && recentSessions.length > 0 ? (
          <View style={styles.recent}>
            <VoxaText variant="title">{t('Recent practice')}</VoxaText>
            {recentSessions.map((session) => (
              <SettingRow
                key={session.id}
                icon={scenarioIcon(session.scenario_id)}
                label={t(session.scenario_title)}
                onPress={() =>
                  router.push({
                    pathname: '/(app)/history/[conversationId]',
                    params: { conversationId: session.id },
                  })
                }
              />
            ))}
            <VoxaButton
              title={t('Practice today')}
              onPress={() => router.push('/(app)/(tabs)')}
              containerStyle={styles.practice}
            />
          </View>
        ) : null}

        <GlassPanel style={styles.levelCard}>
          <View style={styles.levelTop}>
            <View style={styles.levelCopy}>
              <VoxaText variant="caption">{t('Coach stage')}</VoxaText>
              <VoxaText variant="title" style={styles.levelName}>
                {level.current.name}
              </VoxaText>
            </View>
            <View style={styles.xpPill}>
              <VoxaText variant="caption" style={styles.xpPillText}>{t('{xp} XP', { xp })}</VoxaText>
            </View>
          </View>

          <VoxaText variant="body">{level.current.message}</VoxaText>

          <View
            style={styles.track}
            accessible
            accessibilityLabel={
              level.next
                ? t('{progress} percent of the way to {name}', { progress: Math.round(level.progress * 100), name: level.next.name })
                : t('Top Voxa level reached')
            }>
            <View style={[styles.fill, { width: progressWidth }]} />
          </View>

          <VoxaText variant="caption" style={styles.levelFootnote}>
            {level.next
              ? t('{remainingXp} XP to {name}', { remainingXp: level.remainingXp, name: level.next.name })
              : t('Top level reached — keep the habit alive.')}
          </VoxaText>
        </GlassPanel>

        <View style={styles.row}>
          <GlassPanel style={styles.tile}>
            <VoxaText variant="caption" style={styles.metricLabel}>{t('Streak')}</VoxaText>
            <VoxaText variant="hero" style={styles.metricValue}>
              {streak}
            </VoxaText>
            <VoxaText variant="muted">{t('practice days')}</VoxaText>
          </GlassPanel>

          <GlassPanel style={styles.tile}>
            <VoxaText variant="caption" style={styles.metricLabel}>{t('Lifetime')}</VoxaText>
            <VoxaText variant="hero" style={styles.metricValue}>
              {xp}
            </VoxaText>
            <VoxaText variant="muted">{t('total XP')}</VoxaText>
          </GlassPanel>
        </View>

        {userId && progressTrends ? (
          <>
            <VoxaText variant="lead" style={styles.sectionTitle}>{t('Progress trends')}</VoxaText>
            <ProgressTrendsSnapshot
              trends={progressTrends}
              onOpen={() => router.push('/(app)/trends')}
            />
          </>
        ) : null}

        {userId && difficultyRecommendation ? (
          <>
            <VoxaText variant="lead" style={styles.sectionTitle}>{t('Practice difficulty')}</VoxaText>
            <AdaptiveDifficultyCard
              recommendation={difficultyRecommendation}
              onApplySuggested={() => {
                const nextLevel = difficultyRecommendation.suggestedLevel;
                if (!nextLevel) return;
                setPracticeLevelState(nextLevel);
                void setPreferredLevel(memoryLanguage, nextLevel);
                if (adaptiveData) {
                  setDifficultyRecommendation(
                    buildDifficultyRecommendation(adaptiveData, nextLevel),
                  );
                }
              }}
            />
          </>
        ) : null}

        {userId && weeklyPlan ? (
          <>
            <VoxaText variant="lead" style={styles.sectionTitle}>{t('Your weekly plan')}</VoxaText>
            <WeeklyCoachPlanCard
              plan={weeklyPlan}
              languageLabel={launchLanguageLabel(memoryLanguage)}
              levelLabel={
                practiceLevel === 'beginner'
                  ? t('Beginner')
                  : practiceLevel === 'advanced'
                    ? t('Advanced')
                    : t('Intermediate')
              }
              onStart={(item: WeeklyCoachPlanItem) =>
                openScenarioPractice(item.scenarioId, memoryLanguage, {
                  focus: item.focus,
                  mission: item.mission,
                })
              }
            />
          </>
        ) : null}

        {userId && coachMemory ? (
          <>
            <VoxaText variant="lead" style={styles.sectionTitle}>{t('Your coaching pattern')}</VoxaText>
            <CoachMemoryCard
              memory={coachMemory}
              languageLabel={launchLanguageLabel(memoryLanguage)}
              onStartScenario={(scenarioId: ScenarioId) =>
                openScenarioPractice(scenarioId, memoryLanguage)
              }
            />
          </>
        ) : null}

        {userId && correctionMastery ? (
          <>
            <VoxaText variant="lead" style={styles.sectionTitle}>{t('Things you’re mastering')}</VoxaText>
            <CorrectionMasterySnapshot
              mastery={correctionMastery}
              onOpen={() => router.push('/(app)/mastery')}
            />
          </>
        ) : null}

        <VoxaText variant="lead" style={styles.sectionTitle}>{t('What matters here')}</VoxaText>

        <GlassPanel style={styles.coachCard}>
          <ProgressPrinciple
            number="01"
            title={t('Consistency')}
            body={streak > 0 ? tn(streak, 'You’re on a {count}-day run. One missed day doesn’t end it.', 'You’re on a {count}-day run. One missed day doesn’t end it.') : t('Start with one short session. A repeatable habit beats one marathon practice day.')}
          />
          <View style={styles.divider} />
          <ProgressPrinciple
            number="02"
            title={t('Range')}
            body={t('Rotate scenarios. Interview confidence and casual conversation use different muscles.')}
          />
          <View style={styles.divider} />
          <ProgressPrinciple
            number="03"
            title={t('Recovery')}
            body={t('Getting stuck is part of practice. Rephrase, ask for clarification, and keep the conversation moving.')}
          />
        </GlassPanel>

        {!userId ? (
          <GlassPanel style={styles.syncCard}>
            <VoxaText variant="lead" style={styles.syncTitle}>{t('Keep this progress across devices')}</VoxaText>
            <VoxaText variant="muted">{t('Sign in from Profile when you want your XP, streak, and conversation history synced to your account.')}</VoxaText>
          </GlassPanel>
        ) : null}

        <BetaDisclaimer compact />
      </ScrollView>
    </GradientBackground>
  );
}

function ProgressPrinciple({ number, title, body }: { number: string; title: string; body: string }) {
  return (
    <View style={styles.principle}>
      <VoxaText variant="caption" style={styles.principleNumber}>
        {number}
      </VoxaText>
      <View style={styles.principleCopy}>
        <VoxaText variant="body" style={styles.principleTitle}>
          {title}
        </VoxaText>
        <VoxaText variant="muted">{body}</VoxaText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  goal: {
    marginTop: spacing.md,
  },
  container: {
    paddingHorizontal: spacing.lg,
  },
  headline: {
    marginTop: spacing.md,
  },
  weekTitle: {
    fontWeight: '700',
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  recent: {
    marginTop: spacing.xl,
  },
  practice: {
    marginTop: spacing.lg,
  },
  levelCard: {
    marginTop: spacing.xl,
    borderRadius: radii.xl,
  },
  levelTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  levelCopy: {
    flex: 1,
    gap: 2,
  },
  levelName: {
    color: palette.textPrimary,
  },
  xpPill: {
    borderRadius: radii.full,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.selectedLine,
    backgroundColor: palette.selected,
  },
  xpPillText: {
    color: palette.selectedAccent,
    fontWeight: '700',
  },
  track: {
    height: 8,
    borderRadius: radii.full,
    overflow: 'hidden',
    backgroundColor: palette.line,
    marginTop: spacing.lg,
  },
  fill: {
    height: '100%',
    borderRadius: radii.full,
    backgroundColor: palette.accent,
  },
  levelFootnote: {
    marginTop: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.md,
  },
  tile: {
    flex: 1,
    minHeight: 132,
  },
  metricLabel: {
    marginBottom: spacing.xs,
  },
  metricValue: {
    marginBottom: 4,
    fontSize: 40,
    lineHeight: 44,
  },
  sectionTitle: {
    color: palette.textPrimary,
    fontWeight: '700',
    marginTop: spacing.xxl,
    marginBottom: spacing.sm,
  },
  coachCard: {
    gap: spacing.md,
  },
  principle: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  principleNumber: {
    color: palette.accent,
    fontWeight: '700',
    width: 24,
  },
  principleCopy: {
    flex: 1,
    gap: 2,
  },
  principleTitle: {
    color: palette.textPrimary,
    fontWeight: '700',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: palette.line,
    marginVertical: spacing.sm,
  },
  syncCard: {
    marginTop: spacing.md,
  },
  syncTitle: {
    color: palette.textPrimary,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
});
