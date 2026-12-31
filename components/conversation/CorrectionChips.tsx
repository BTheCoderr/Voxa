import { VoxaText } from '@/components/ui/VoxaText';
import { palette, radii, spacing } from '@/constants/theme';
import { StyleSheet, View } from 'react-native';
import { t } from '@/lib/i18n/core';

type Props = {
  items: string[];
};

export function CorrectionChips({ items }: Props) {
  if (items.length === 0) return null;

  return (
    <View style={styles.wrap}>
      <VoxaText variant="caption" style={styles.heading}>{t('Gentle notes')}</VoxaText>
      {items.map((item, i) => (
        <View key={`${i}-${item.slice(0, 12)}`} style={styles.chip}>
          <VoxaText variant="body" style={styles.chipText}>
            {item}
          </VoxaText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.xs,
  },
  heading: {
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  chip: {
    borderRadius: radii.md,
    padding: spacing.sm,
    backgroundColor: palette.panel,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.line,
  },
  chipText: {
    color: palette.textPrimary,
    fontSize: 15,
  },
});
