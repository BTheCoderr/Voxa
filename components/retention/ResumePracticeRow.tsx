import { Pressable, StyleSheet, View } from 'react-native';

import { VoxaText } from '@/components/ui/VoxaText';
import { colors, palette, spacing } from '@/constants/theme';
import type { UnfinishedPractice } from '@/lib/retention/storage';

type Props = {
  unfinished: UnfinishedPractice;
  onResume: () => void;
  onDismiss: () => void;
};

export function ResumePracticeRow({ unfinished, onResume, onDismiss }: Props) {
  return (
    <View style={styles.wrap}>
      <VoxaText variant="caption" style={styles.eyebrow}>
        Resume
      </VoxaText>
      <Pressable accessibilityRole="button" onPress={onResume} style={styles.row}>
        <View style={styles.copy}>
          <VoxaText variant="lead" style={styles.title}>
            {unfinished.scenarioTitle}
          </VoxaText>
          <VoxaText variant="caption">
            {unfinished.mode === 'voice' ? 'Voice practice' : 'Text practice'} · unfinished
          </VoxaText>
        </View>
        <VoxaText variant="lead" style={styles.chevron}>
          ›
        </VoxaText>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={onDismiss} hitSlop={8}>
        <VoxaText variant="caption" style={styles.dismiss}>
          Clear
        </VoxaText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginTop: spacing.md,
    gap: spacing.xs,
  },
  eyebrow: {
    textTransform: 'uppercase',
    letterSpacing: 1,
    color: colors.grape,
    fontWeight: '700',
  },
  row: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
    paddingVertical: spacing.sm,
  },
  copy: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontWeight: '700',
    color: colors.plum,
  },
  chevron: {
    color: colors.plum,
    fontWeight: '700',
  },
  dismiss: {
    alignSelf: 'flex-start',
    color: palette.textMuted,
  },
});