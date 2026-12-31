import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, View } from 'react-native';

import { SurfaceToneContext } from '@/components/ui/surfaceTone';
import { VoxaText } from '@/components/ui/VoxaText';
import { palette, radii, spacing } from '@/constants/theme';
import type { LessonNode } from '@/lib/lessons/types';
import { t } from '@/lib/i18n/core';
import { pointingIcon } from '@/lib/text/direction';

type Props = {
  lesson: LessonNode;
  locked: boolean;
  completed: boolean;
  onPress: () => void;
};

export function LessonNodeCard({ lesson, locked, completed, onPress }: Props) {
  const status = locked ? t('Locked') : completed ? t('Completed') : t('Ready');
  const current = !locked && !completed;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('Lesson {order}, {title}, {status}', { order: lesson.order, title: t(lesson.title), status })}
      accessibilityState={{ disabled: locked }}
      disabled={locked}
      onPress={onPress}
      style={({ pressed }) => [styles.card, current && styles.current, pressed && styles.pressed]}>
      <SurfaceToneContext.Provider value={current ? 'lavender' : 'ivory'}>
        <View style={[styles.badge, completed && styles.badgeDone, current && styles.badgeCurrent]}>
          {locked ? (
            <Ionicons name="lock-closed-outline" size={18} color={palette.textMuted} />
          ) : completed ? (
            <Ionicons name="checkmark" size={20} color={palette.canvas} />
          ) : (
            <VoxaText variant="body" style={styles.number}>
              {lesson.order}
            </VoxaText>
          )}
        </View>
        <View style={styles.copy}>
          <VoxaText variant="lead" style={[styles.title, locked && styles.lockedTitle]}>
            {t(lesson.title)}
          </VoxaText>
          <VoxaText variant="caption">
            {locked ? t('Finish the lesson before this one to unlock it.') : t(lesson.subtitle)}
          </VoxaText>
        </View>
        {locked ? null : <Ionicons name={pointingIcon('chevron-forward')} size={20} color={current ? palette.onSelected : palette.textPrimary} />}
      </SurfaceToneContext.Provider>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: palette.line,
  },
  current: {
    borderColor: palette.selected,
    backgroundColor: palette.selected,
  },
  pressed: {
    opacity: 0.7,
  },
  badge: {
    width: 40,
    height: 40,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.panel,
  },
  badgeDone: {
    backgroundColor: palette.textPrimary,
  },
  badgeCurrent: {
    backgroundColor: palette.action,
  },
  number: {
    color: palette.onAction,
    fontWeight: '800',
  },
  copy: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontWeight: '700',
  },
  lockedTitle: {
    color: palette.textMuted,
  },
});
