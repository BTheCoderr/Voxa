import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GuideLibrary } from '@/components/guides/GuideLibrary';
import { GuidedLessonsCard } from '@/components/lessons/GuidedLessonsCard';
import { ScreenshotMarketingBanner } from '@/components/marketing/ScreenshotMarketingBanner';
import { LanguagePathPicker } from '@/components/practice/LanguagePathPicker';
import { PracticeModeFraming } from '@/components/practice/PracticeModeFraming';
import { ScenarioRow } from '@/components/scenario/ScenarioRow';
import { BetaDisclaimer } from '@/components/ui/BetaDisclaimer';
import { GradientBackground } from '@/components/ui/GradientBackground';
import { ScreenLoading } from '@/components/ui/ScreenStates';
import { SegmentTabs } from '@/components/ui/SegmentTabs';
import { VoxaText } from '@/components/ui/VoxaText';
import {
  SCENARIOS,
  SCENARIO_TOPICS,
  type LaunchLanguage,
  type ScenarioId,
  type ScenarioTopic,
} from '@/constants/scenarios';
import { palette, radii, spacing } from '@/constants/theme';
import { getAiPracticeMode, isVoicePracticeMode } from '@/lib/ai/mode';
import { openScenarioPractice } from '@/lib/ai/openPractice';
import { trackEvent } from '@/lib/analytics/track';
import { DEFAULT_LAUNCH_LANGUAGE } from '@/lib/learningPath/display';
import { getLessonLevel } from '@/lib/lessons/level';
import { getCompletedLessonIds } from '@/lib/lessons/progress';
import { getPreferredLanguage, setPreferredLanguage } from '@/lib/preferences/storage';
import { isScreenshotMode } from '@/lib/presentation/screenshotMode';
import type { UserLevel } from '@/lib/realtime/types';
import { t } from '@/lib/i18n/core';
import { useScreenReady } from '@/lib/perf/perf';

type LibraryState = {
  language: LaunchLanguage;
  lessonLevel: UserLevel;
  completedLessonIds: string[];
};

async function loadLibrary(language: LaunchLanguage): Promise<LibraryState> {
  const [lessonLevel, completedLessonIds] = await Promise.all([
    getLessonLevel(language),
    getCompletedLessonIds(),
  ]);
  return { language, lessonLevel, completedLessonIds };
}

/** Learn: guides and lessons. Conversations: every scenario. `?view=conversations` opens the second. */
export default function LibraryScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ view?: string }>();
  const view = params.view === 'conversations' ? 'conversations' : 'learn';
  const [library, setLibrary] = useState<LibraryState | null>(null);
  const [topic, setTopic] = useState<ScenarioTopic | 'all'>('all');

  useFocusEffect(
    useCallback(() => {
      let active = true;
      void (async () => {
        const next = await loadLibrary((await getPreferredLanguage()) ?? DEFAULT_LAUNCH_LANGUAGE);
        if (active) setLibrary(next);
      })();
      return () => {
        active = false;
      };
    }, []),
  );

  const scenarios = useMemo(
    () => 
      SCENARIOS.filter(
        (scenario) =>
          topic === 'all' || scenario.topic === topic,
      ),
    [topic],
  );

  useScreenReady('library', Boolean(library));

  if (!library) {
    return <ScreenLoading message={t('Loading conversations…')} />;
  }

  const selectLanguage = async (next: LaunchLanguage) => {
    trackEvent('learning_path_selected', { language: next });
    await setPreferredLanguage(next);
    setLibrary(await loadLibrary(next));
  };

  const startScenario = (scenarioId: ScenarioId) => {
    trackEvent('scenario_selected', {
      scenario_id: scenarioId,
      mode: getAiPracticeMode(),
      learning_path: library.language,
      source: 'scenario_library',
    });
    openScenarioPractice(scenarioId, library.language);
  };

  return (
    <GradientBackground>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: insets.top + spacing.lg, paddingBottom: spacing.xxl },
        ]}
        showsVerticalScrollIndicator={false}>
        <VoxaText variant="hero" accessibilityRole="header">
          {t('Library')}
        </VoxaText>

        <LanguagePathPicker value={library.language} onChange={(next) => void selectLanguage(next)} />

        <SegmentTabs
          tabs={[
            { id: 'learn', label: t('Learn') },
            { id: 'conversations', label: t('Conversations') },
          ]}
          value={view}
          onChange={(next) => router.setParams({ view: next })}
        />

        {view === 'learn' ? (
          <>
            <GuideLibrary key={library.language} language={library.language} level={library.lessonLevel} />
            <View style={styles.lessons}>
              <GuidedLessonsCard
                language={library.language}
                level={library.lessonLevel}
                completedIds={library.completedLessonIds}
              />
            </View>
          </>
        ) : (
          <>
            <View style={styles.topics}>
              <TopicChip label={t('All')} active={topic === 'all'} onPress={() => setTopic('all')} />
              {SCENARIO_TOPICS.map((option) => (
                <TopicChip
                  key={option.id}
                  label={t(option.label)}
                  active={topic === option.id}
                  onPress={() => setTopic(option.id)}
                />
              ))}
            </View>

            {isScreenshotMode() ? <ScreenshotMarketingBanner /> : null}

            <View>
              {scenarios.map((scenario) => (
                <ScenarioRow
                  key={scenario.id}
                  scenario={scenario}
                  onPress={() => startScenario(scenario.id)}
                />
              ))}
            </View>

            {!isScreenshotMode() && !isVoicePracticeMode() ? <PracticeModeFraming /> : null}
          </>
        )}

        <BetaDisclaimer compact />
      </ScrollView>
    </GradientBackground>
  );
}

function TopicChip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={({ pressed }) => [styles.topic, active && styles.topicActive, pressed && styles.pressed]}>
      <VoxaText variant="body" style={active && styles.topicTextActive}>
        {label}
      </VoxaText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scroll: {
    paddingHorizontal: spacing.lg,
  },
  topics: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  topic: {
    minHeight: 48,
    minWidth: 64,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: palette.controlLine,
  },
  topicActive: {
    borderColor: palette.selected,
    backgroundColor: palette.selected,
  },
  topicTextActive: {
    color: palette.onSelected,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.6,
  },
  lessons: {
    marginTop: spacing.xl,
  },
});
