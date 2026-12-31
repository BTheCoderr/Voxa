import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LessonNodeCard } from '@/components/lessons/LessonNodeCard';
import { BackButton } from '@/components/ui/BackButton';
import { GradientBackground } from '@/components/ui/GradientBackground';
import { ScreenLoading } from '@/components/ui/ScreenStates';
import { VoxaText } from '@/components/ui/VoxaText';
import { getLessonsForPath } from '@/constants/lessonPaths';
import type { LaunchLanguage } from '@/constants/scenarios';
import { spacing } from '@/constants/theme';
import { DEFAULT_LAUNCH_LANGUAGE, launchLanguageLabel } from '@/lib/learningPath/display';
import { getLessonLevel } from '@/lib/lessons/level';
import { openLessonDetail } from '@/lib/lessons/openLesson';
import { getCompletedLessonIds, isLessonCompleted, isLessonUnlocked } from '@/lib/lessons/progress';
import { getPreferredLanguage } from '@/lib/preferences/storage';
import { practiceLevelLabel } from '@/lib/progress/adaptiveDifficulty';
import type { UserLevel } from '@/lib/realtime/types';

type LessonPath = {
  language: LaunchLanguage;
  level: UserLevel;
  completedIds: string[];
};

export default function LessonMapScreen() {
  const insets = useSafeAreaInsets();
  const [path, setPath] = useState<LessonPath | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      void (async () => {
        const language = (await getPreferredLanguage()) ?? DEFAULT_LAUNCH_LANGUAGE;
        const [level, completedIds] = await Promise.all([
          getLessonLevel(language),
          getCompletedLessonIds(),
        ]);
        if (active) setPath({ language, level, completedIds });
      })();
      return () => {
        active = false;
      };
    }, []),
  );

  if (!path) {
    return <ScreenLoading message="Loading your path…" />;
  }

  const { language, level, completedIds } = path;
  const lessons = getLessonsForPath(language, level);

  return (
    <GradientBackground>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: insets.top + spacing.sm, paddingBottom: insets.bottom + spacing.xxl },
        ]}
        showsVerticalScrollIndicator={false}>
        <BackButton />
        <VoxaText variant="hero">Guided lessons</VoxaText>
        <VoxaText variant="body">
          {launchLanguageLabel(language)} · {practiceLevelLabel(level)} · {lessons.length} lessons
        </VoxaText>
        {language === 'arabic' ? (
          <VoxaText variant="caption">These lessons use Modern Standard Arabic, not a dialect.</VoxaText>
        ) : null}

        <View style={styles.path}>
          {lessons.map((lesson) => (
            <LessonNodeCard
              key={lesson.id}
              lesson={lesson}
              locked={!isLessonUnlocked(lesson.id, language, level, completedIds)}
              completed={isLessonCompleted(lesson.id, completedIds)}
              onPress={() => openLessonDetail(lesson.id)}
            />
          ))}
        </View>
      </ScrollView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  scroll: {
    paddingHorizontal: spacing.lg,
    gap: spacing.xs,
  },
  path: {
    marginTop: spacing.lg,
    gap: spacing.sm,
  },
});
