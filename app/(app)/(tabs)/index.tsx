import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GuidedLessonsCard } from '@/components/lessons/GuidedLessonsCard';
import { ComebackNudgeCard } from '@/components/practice/ComebackNudgeCard';
import { DailyCoachCard } from '@/components/practice/DailyCoachCard';
import { WeeklyCoachPlanCard } from '@/components/progress/WeeklyCoachPlanCard';
import { LanguagePathPicker } from '@/components/practice/LanguagePathPicker';
import { BetaDisclaimer } from '@/components/ui/BetaDisclaimer';
import { BrandHeader } from '@/components/ui/BrandHeader';
import { GlassPanel } from '@/components/ui/GlassPanel';
import { GradientBackground } from '@/components/ui/GradientBackground';
import { ScreenLoading } from '@/components/ui/ScreenStates';
import { VoxaText } from '@/components/ui/VoxaText';
import { getScenario, SCENARIOS, type LaunchLanguage, type ScenarioId } from '@/constants/scenarios';
import { palette, spacing } from '@/constants/theme';
import { trackEvent } from '@/lib/analytics/track';
import { openScenarioPractice } from '@/lib/ai/openPractice';
import { useAuth } from '@/lib/auth/AuthContext';
import { getRecentReviewedConversations } from '@/lib/db/conversations';
import { getLessonLevel } from '@/lib/lessons/level';
import { getCompletedLessonIds } from '@/lib/lessons/progress';
import { getAiPracticeMode } from '@/lib/ai/mode';
import { DEFAULT_LAUNCH_LANGUAGE, launchLanguageLabel } from '@/lib/learningPath/display';
import {
  getPreferredLanguage,
  getPreferredLevel,
  setPreferredLanguage,
} from '@/lib/preferences/storage';
import {
  buildMissionFromCoachMemory,
  loadPersonalizedMission,
  type PersonalizedMission,
} from '@/lib/practice/coachPlan';
import {
  buildComebackNudge,
  dismissComebackNudgeToday,
  getComebackNudgesEnabled,
  isComebackNudgeDismissedToday,
  type ComebackNudge,
} from '@/lib/practice/comeback';
import { getSituation } from '@/constants/situations';
import { duePhrases } from '@/lib/phrases/phrasebook';
import { usePhrasebook } from '@/lib/phrases/usePhrasebook';
import { getDailyMission, wasActiveToday } from '@/lib/practice/dailyMission';
import { rotateScenarios, type RecentPractice } from '@/lib/practice/recentPractice';
import { loadRecent } from '@/lib/practice/recentStorage';
import { nextStep, planSteps, whenLabel, type PrepPlan } from '@/lib/prepare/plan';
import { usePrepPlan } from '@/lib/prepare/usePrepPlan';
import { localDayKey } from '@/lib/progress/streak';
import { loadUnfinished } from '@/lib/practice/unfinishedStorage';
import { buildLearnerCoachMemory } from '@/lib/progress/coachMemory';
import { practiceLevelLabel } from '@/lib/progress/adaptiveDifficulty';
import { getCoachLevel } from '@/lib/progress/levels';
import {
  loadWeeklyCoachPlan,
  type WeeklyCoachPlan,
  type WeeklyCoachPlanItem,
} from '@/lib/progress/weeklyCoachPlan';
import { useProgress } from '@/lib/progress/useProgress';
import { toApiLearningPath } from '@/lib/realtime/learningPath';
import { supabase } from '@/lib/supabase/client';
import type { UserLevel } from '@/lib/realtime/types';
import { t, tn } from '@/lib/i18n/core';
import { pointingIcon } from '@/lib/text/direction';

export default function PracticeHomeScreen() {
  const insets = useSafeAreaInsets();
  const [language, setLanguage] = useState<LaunchLanguage | null | undefined>(undefined);
  const [personalizedMission, setPersonalizedMission] = useState<PersonalizedMission | null>(null);
  const [weeklyPlan, setWeeklyPlan] = useState<WeeklyCoachPlan | null>(null);
  const [practiceLevel, setPracticeLevel] = useState<UserLevel>('intermediate');
  const [coachNudgesEnabled, setCoachNudgesEnabled] = useState(true);
  const [visibleComebackNudge, setVisibleComebackNudge] =
    useState<ComebackNudge | null>(null);
  const [lastSession, setLastSession] = useState<{ id: string; title: string } | null>(null);
  const [unfinished, setUnfinished] = useState<{ scenarioId: ScenarioId; title: string } | null>(null);
  const [lessonPath, setLessonPath] = useState<{ level: UserLevel; completedIds: string[] } | null>(null);
  const [recent, setRecent] = useState<RecentPractice>({});
  const plan = usePrepPlan();
  const { phrases } = usePhrasebook();
  const userId = useAuth().user?.id;
  const { progress, progressHydrated, refresh } = useProgress();

  useFocusEffect(
    useCallback(() => {
      void (async () => {
        const [stored, localPlan, nudgesEnabled] = await Promise.all([
          getPreferredLanguage(),
          loadPersonalizedMission(),
          getComebackNudgesEnabled(),
        ]);
        const selectedLanguage = stored ?? DEFAULT_LAUNCH_LANGUAGE;
        const selectedLevel = await getPreferredLevel(selectedLanguage);
        let resolvedPlan = localPlan;

        setRecent(await loadRecent());
        const saved = userId && getAiPracticeMode() === 'text' ? await loadUnfinished(userId) : null;
        const savedScenario = saved ? getScenario(saved.scenarioId as ScenarioId) : undefined;
        setUnfinished(
          savedScenario && saved?.learningPath === toApiLearningPath(selectedLanguage)
            ? { scenarioId: savedScenario.id, title: savedScenario.title }
            : null,
        );

        if (userId) {
          try {
            const learningPath = toApiLearningPath(selectedLanguage);
            const [rows, loadedWeeklyPlan] = await Promise.all([
              getRecentReviewedConversations(
                supabase,
                userId,
                learningPath,
                10,
              ),
              loadWeeklyCoachPlan(
                supabase,
                userId,
                learningPath,
              ),
            ]);
            if (!resolvedPlan) {
              resolvedPlan = buildMissionFromCoachMemory(buildLearnerCoachMemory(rows));
            }
            setWeeklyPlan(loadedWeeklyPlan);
            setLastSession(rows[0] ? { id: rows[0].id, title: rows[0].scenario_title } : null);
          } catch (error) {
            console.warn('loadCloudCoaching', error);
            setWeeklyPlan(null);
            setLastSession(null);
          }
        } else {
          setWeeklyPlan(null);
          setLastSession(null);
        }

        const [lessonLevel, completedIds] = await Promise.all([
          getLessonLevel(selectedLanguage),
          getCompletedLessonIds(),
        ]);
        setLessonPath({ level: lessonLevel, completedIds });

        setLanguage(selectedLanguage);
        setPracticeLevel(selectedLevel);
        setCoachNudgesEnabled(nudgesEnabled);
        setPersonalizedMission(resolvedPlan);
        await refresh();
      })();
    }, [refresh, userId]),
  );

  const onLanguageChange = useCallback(async (lang: LaunchLanguage) => {
    setLanguage(lang);
    setUnfinished(null);
    const nextLevel = await getPreferredLevel(lang);
    setPracticeLevel(nextLevel);
    await setPreferredLanguage(lang);
    const [lessonLevel, completedIds] = await Promise.all([getLessonLevel(lang), getCompletedLessonIds()]);
    setLessonPath({ level: lessonLevel, completedIds });
    trackEvent('learning_path_selected', { language: lang });

    if (!userId) {
      setWeeklyPlan(null);
      return;
    }

    try {
      const learningPath = toApiLearningPath(lang);
      const [plan, rows] = await Promise.all([
        loadWeeklyCoachPlan(supabase, userId, learningPath),
        getRecentReviewedConversations(supabase, userId, learningPath, 1),
      ]);
      setWeeklyPlan(plan);
      setLastSession(rows[0] ? { id: rows[0].id, title: rows[0].scenario_title } : null);
    } catch (error) {
      console.warn('loadWeeklyCoachPlanAfterPathChange', error);
      setWeeklyPlan(null);
      setLastSession(null);
    }
  }, [userId]);

  const effectiveLanguage = language ?? DEFAULT_LAUNCH_LANGUAGE;

  // The five practiced longest ago, so the same scenario doesn't keep coming back.
  const dailyMission = getDailyMission(
    rotateScenarios(SCENARIOS, recent, toApiLearningPath(effectiveLanguage)).slice(0, 5),
  );
  const due = duePhrases(phrases, toApiLearningPath(effectiveLanguage)).length;
  const personalizedScenario = useMemo(() => {
    if (!personalizedMission) return null;
    return getScenario(personalizedMission.scenarioId as ScenarioId) ?? null;
  }, [personalizedMission]);
  const coachMission = personalizedScenario ?? dailyMission;
  const level = getCoachLevel(progress?.xp ?? 0);
  const completedToday = wasActiveToday(progress?.lastDay);

  const comebackCandidate = useMemo(
    () =>
      buildComebackNudge({
        weeklyPlan,
        streak: progress?.streak ?? 0,
        lastActivityDay: progress?.lastDay,
        fallbackScenarioId: coachMission?.id ?? null,
      }),
    [coachMission?.id, progress?.lastDay, progress?.streak, weeklyPlan],
  );

  useEffect(() => {
    let active = true;

    void (async () => {
      if (!comebackCandidate) {
        if (active) setVisibleComebackNudge(null);
        return;
      }

      if (!coachNudgesEnabled) {
        if (active) setVisibleComebackNudge(null);
        return;
      }

      const dismissed = await isComebackNudgeDismissedToday(comebackCandidate);
      if (!active) return;
      setVisibleComebackNudge(dismissed ? null : comebackCandidate);
    })();

    return () => {
      active = false;
    };
  }, [coachNudgesEnabled, comebackCandidate]);

  const startScenario = useCallback(
    (
      scenarioId: (typeof SCENARIOS)[number]['id'],
      source: 'daily_mission' | 'coach_recommendation',
    ) => {
      trackEvent('scenario_selected', {
        scenario_id: scenarioId,
        mode: getAiPracticeMode(),
        learning_path: effectiveLanguage,
        source,
      });
      openScenarioPractice(scenarioId, effectiveLanguage);
    },
    [effectiveLanguage],
  );

  if (language === undefined || !progressHydrated) {
    return <ScreenLoading message={t('Preparing your practice…')} />;
  }

  return (
    <GradientBackground>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: insets.top + spacing.sm, paddingBottom: spacing.xxl },
        ]}
        showsVerticalScrollIndicator={false}>
        <BrandHeader onProfile={() => router.push('/(app)/(tabs)/profile')} />

        <VoxaText variant="hero" style={styles.headline}>{t('What’s coming up?')}</VoxaText>

        <LanguagePathPicker value={effectiveLanguage} onChange={(lang) => void onLanguageChange(lang)} />

        <HomeRow
          caption={plan ? prepCaption(plan) : t('An interview, a trip, a hard talk')}
          title={plan ? t(getSituation(plan.situation)!.label) : t('Prepare for something real')}
          action={plan ? t('Open') : t('Start')}
          onPress={() => router.push('/(app)/prepare')}
        />

        {unfinished ? (
          <HomeRow
            caption={t('Unfinished practice')}
            title={t(unfinished.title)}
            action={t('Continue')}
            onPress={() => openScenarioPractice(unfinished.scenarioId, effectiveLanguage)}
          />
        ) : null}

        {due > 0 ? (
          <HomeRow
            caption={t('Saved phrases')}
            title={tn(due, '{count} phrase to review', '{count} phrases to review')}
            action={t('Review')}
            onPress={() => router.push('/(app)/phrases')}
          />
        ) : null}

        {visibleComebackNudge ? (
          <ComebackNudgeCard
            nudge={visibleComebackNudge}
            onStart={() => {
              trackEvent('comeback_nudge_started', {
                kind: visibleComebackNudge.kind,
                scenario_id: visibleComebackNudge.scenarioId,
                week_key: visibleComebackNudge.weekKey,
                learning_path: effectiveLanguage,
              });
              openScenarioPractice(
                visibleComebackNudge.scenarioId,
                effectiveLanguage,
                {
                  focus: visibleComebackNudge.focus,
                  mission: visibleComebackNudge.mission,
                },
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
        ) : null}

        {coachMission ? (
          <DailyCoachCard
            scenario={coachMission}
            languageLabel={launchLanguageLabel(effectiveLanguage)}
            streak={progress?.streak ?? 0}
            completedToday={completedToday}
            personalizedMission={personalizedScenario ? personalizedMission : null}
            onStart={() =>
              startScenario(
                coachMission.id,
                personalizedScenario ? 'coach_recommendation' : 'daily_mission',
              )
            }
          />
        ) : null}

        {lastSession ? (
          <HomeRow
            caption={t('Last time')}
            title={t(lastSession.title)}
            action={t('Review session')}
            onPress={() =>
              router.push({
                pathname: '/(app)/history/[conversationId]',
                params: { conversationId: lastSession.id },
              })
            }
          />
        ) : null}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('Open progress')}
          onPress={() => router.push('/(app)/(tabs)/progress')}>
          <GlassPanel style={styles.momentumStrip}>
            <View style={styles.momentumRow}>
              <View style={styles.momentumStage}>
                <VoxaText variant="caption">{t('Coach stage')}</VoxaText>
                <VoxaText variant="lead" style={styles.metricValue}>
                  {level.current.name}
                </VoxaText>
              </View>
              <View style={styles.momentumDivider} />
              <View style={styles.momentumMetric}>
                <VoxaText variant="caption">{t('Streak')}</VoxaText>
                <VoxaText variant="lead" style={styles.metricValue}>
                  {progress?.streak ?? 0}d
                </VoxaText>
              </View>
              <View style={styles.momentumDivider} />
              <View style={styles.momentumMetric}>
                <VoxaText variant="caption">{t('XP')}</VoxaText>
                <VoxaText variant="lead" style={styles.metricValue}>
                  {progress?.xp ?? 0}
                </VoxaText>
              </View>
            </View>
          </GlassPanel>
        </Pressable>

        {lessonPath ? (
          <View style={styles.section}>
            <GuidedLessonsCard
              language={effectiveLanguage}
              level={lessonPath.level}
              completedIds={lessonPath.completedIds}
            />
          </View>
        ) : null}

        {userId && weeklyPlan ? (
          <View style={styles.section}>
            <WeeklyCoachPlanCard
              plan={weeklyPlan}
              languageLabel={launchLanguageLabel(effectiveLanguage)}
              levelLabel={practiceLevelLabel(practiceLevel)}
              onStart={(item: WeeklyCoachPlanItem) => {
                trackEvent('weekly_coach_plan_started', {
                  scenario_id: item.scenarioId,
                  source: item.source,
                  week_key: weeklyPlan.weekKey,
                  learning_path: effectiveLanguage,
                });
                openScenarioPractice(item.scenarioId, effectiveLanguage, {
                  focus: item.focus,
                  mission: item.mission,
                });
              }}
            />
          </View>
        ) : null}

        <BetaDisclaimer compact />
      </ScrollView>
    </GradientBackground>
  );
}

function prepCaption(plan: PrepPlan): string {
  const when = plan.date ? whenLabel(plan.date, localDayKey()) : t('Coming up');
  const next = nextStep(plan);
  if (!plan.experience) return t('Finish your answers');
  return next === null ? t('{when} · All practices done', { when }) : t('{when} · Next: {title}', { when, title: t(planSteps(plan)[next]!.title) });
}

function HomeRow({
  caption,
  title,
  action,
  onPress,
}: {
  caption: string;
  title: string;
  action: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${caption}. ${action}`}
      onPress={onPress}
      style={({ pressed }) => [styles.lastSession, pressed && styles.pressed]}>
      <View style={styles.lastSessionCopy}>
        <VoxaText variant="caption">{caption}</VoxaText>
        <VoxaText variant="lead" style={styles.metricValue}>
          {title}
        </VoxaText>
      </View>
      <VoxaText variant="body" style={styles.review}>
        {action}
      </VoxaText>
      <Ionicons name={pointingIcon('chevron-forward')} size={20} color={palette.textPrimary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scroll: {
    paddingHorizontal: spacing.lg,
  },
  headline: {
    marginTop: spacing.md,
  },
  section: {
    marginTop: spacing.xl,
  },
  momentumStrip: {
    marginTop: spacing.xl,
  },
  momentumRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  momentumStage: {
    flex: 2,
    gap: 2,
  },
  momentumMetric: {
    flex: 1,
    gap: 2,
  },
  metricValue: {
    fontWeight: '700',
  },
  momentumDivider: {
    width: 1,
    height: 34,
    backgroundColor: palette.line,
  },
  lastSession: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: palette.line,
  },
  lastSessionCopy: {
    flex: 1,
  },
  review: {
    color: palette.accent,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.6,
  },
});
