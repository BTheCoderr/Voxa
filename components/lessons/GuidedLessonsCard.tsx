import { StyleSheet } from 'react-native';

import { GlassPanel } from '@/components/ui/GlassPanel';
import { VoxaButton } from '@/components/ui/VoxaButton';
import { VoxaText } from '@/components/ui/VoxaText';
import { getLessonsForPath } from '@/constants/lessonPaths';
import type { LaunchLanguage } from '@/constants/scenarios';
import { spacing } from '@/constants/theme';
import { trackEvent } from '@/lib/analytics/track';
import { openLessonDetail, openLessonMap } from '@/lib/lessons/openLesson';
import { findContinueLesson, isLessonCompleted } from '@/lib/lessons/progress';
import type { UserLevel } from '@/lib/realtime/types';
import { t } from '@/lib/i18n/core';

type Props = {
  language: LaunchLanguage;
  level: UserLevel;
  completedIds: string[];
};

export function GuidedLessonsCard({ language, level, completedIds }: Props) {
  const lessons = getLessonsForPath(language, level);
  const completedCount = lessons.filter((lesson) => isLessonCompleted(lesson.id, completedIds)).length;
  const nextLesson = findContinueLesson(language, level, completedIds);

  return (
    <GlassPanel style={styles.card}>
      <VoxaText variant="title">{t('Guided lessons')}</VoxaText>
      <VoxaText variant="body">
        {nextLesson
          ? t('Learn a few useful phrases, then practice them in a conversation.')
          : t('You’ve finished this path. Review any lesson on the map.')}
      </VoxaText>
      <VoxaText variant="caption">{t('{completedCount} of {count} lessons complete', { completedCount, count: lessons.length })}</VoxaText>
      {nextLesson ? (
        <VoxaButton
          title={`${completedCount > 0 ? t('Continue') : t('Start')}: ${nextLesson.title}`}
          onPress={() => {
            trackEvent('guided_lessons_continue', { lesson_id: nextLesson.id });
            openLessonDetail(nextLesson.id);
          }}
          containerStyle={styles.primary}
        />
      ) : null}
      <VoxaButton
        title={t('Open lesson map')}
        variant="ghost"
        onPress={() => {
          trackEvent('guided_lessons_opened', { learning_path: language });
          openLessonMap();
        }}
      />
    </GlassPanel>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
  },
  primary: {
    marginTop: spacing.xs,
  },
});
