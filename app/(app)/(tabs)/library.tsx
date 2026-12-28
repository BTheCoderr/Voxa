import { useCallback, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GuidedLessonsCard } from '@/components/lessons/GuidedLessonsCard';
import { ScreenshotMarketingBanner } from '@/components/marketing/ScreenshotMarketingBanner';
import { LanguagePathPicker } from '@/components/practice/LanguagePathPicker';
import { PracticeLevelPicker } from '@/components/practice/PracticeLevelPicker';
import { PracticeModeFraming } from '@/components/practice/PracticeModeFraming';
import { ScenarioRow } from '@/components/scenario/ScenarioRow';
import { BetaDisclaimer } from '@/components/ui/BetaDisclaimer';
import { GradientBackground } from '@/components/ui/GradientBackground';
import { ScreenLoading } from '@/components/ui/ScreenStates';
import { VoxaText } from '@/components/ui/VoxaText';
import { SCENARIOS, type LaunchLanguage, type ScenarioId } from '@/constants/scenarios';
import { spacing } from '@/constants/theme';
import { getAiPracticeMode, isVoicePracticeMode } from '@/lib/ai/mode';
import { openScenarioPractice } from '@/lib/ai/openPractice';
import { trackEvent } from '@/lib/analytics/track';
import { DEFAULT_LAUNCH_LANGUAGE } from '@/lib/learningPath/display';
import { getLessonLevel } from '@/lib/lessons/level';
import { getCompletedLessonIds } from '@/lib/lessons/progress';
import {
  getPreferredLanguage,
  getPreferredLevel,
  setPreferredLanguage,
  setPreferredLevel,
} from '@/lib/preferences/storage';
import { isScreenshotMode } from '@/lib/presentation/screenshotMode';
import type { UserLevel } from '@/lib/realtime/types';

type LibraryState = {
  language: LaunchLanguage;
  practiceLevel: UserLevel;
  lessonLevel: UserLevel;
  completedLessonIds: string[];
};

async function loadLibrary(language: LaunchLanguage): Promise<LibraryState> {
  const [practiceLevel, lessonLevel, completedLessonIds] = await Promise.all([
    getPreferredLevel(language),
    getLessonLevel(language),
    getCompletedLessonIds(),
  ]);
  return { language, practiceLevel, lessonLevel, completedLessonIds };
}

export default function LibraryScreen() {
  const insets = useSafeAreaInsets();
  const [library, setLibrary] = useState<LibraryState | null>(null);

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

  const language = library?.language;
  const scenarios = useMemo(
    () => (language ? SCENARIOS.filter((scenario) => scenario.languages.includes(language)) : []),
    [language],
  );

  if (!library) {
    return <ScreenLoading message="Loading conversations…" />;
  }

  const selectLanguage = async (next: LaunchLanguage) => {
    trackEvent('learning_path_selected', { language: next });
    await setPreferredLanguage(next);
    setLibrary(await loadLibrary(next));
  };

  const selectLevel = async (level: UserLevel) => {
    trackEvent('practice_level_selected', {
      learning_path: library.language,
      level,
      source: 'library',
    });
    await setPreferredLevel(library.language, level);
    setLibrary(await loadLibrary(library.language));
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
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: insets.top + spacing.lg, paddingBottom: spacing.xxl },
        ]}
        showsVerticalScrollIndicator={false}>
        <VoxaText variant="hero">Conversations</VoxaText>

        <LanguagePathPicker value={library.language} onChange={(next) => void selectLanguage(next)} />

        <View style={styles.level}>
          <PracticeLevelPicker
            value={library.practiceLevel}
            onChange={(level) => void selectLevel(level)}
            showDescriptions
          />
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

        <View style={styles.lessons}>
          <GuidedLessonsCard
            language={library.language}
            level={library.lessonLevel}
            completedIds={library.completedLessonIds}
          />
        </View>

        {!isScreenshotMode() && !isVoicePracticeMode() ? <PracticeModeFraming /> : null}

        <BetaDisclaimer compact />
      </ScrollView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  scroll: {
    paddingHorizontal: spacing.lg,
  },
  level: {
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  lessons: {
    marginTop: spacing.xl,
  },
});
