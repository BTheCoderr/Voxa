import { StyleSheet, View } from 'react-native';

import { VoxaText } from '@/components/ui/VoxaText';
import { radii, spacing, typography } from '@/constants/theme';
import { useThemeSurface } from '@/lib/ui/surfaces';

type Props = {
  items: string[];
};

export function CorrectionChips({ items }: Props) {
  const surface = useThemeSurface();

  if (items.length === 0) return null;

  return (
    <View style={styles.wrap}>
      <VoxaText variant="caption" style={styles.heading}>
        Gentle notes
      </VoxaText>
      {items.map((t, i) => (
        <View
          key={`${i}-${t.slice(0, 12)}`}
          style={[
            styles.chip,
            { backgroundColor: surface.correctionBg, borderColor: surface.correctionBorder },
          ]}>
          <VoxaText variant="body" style={styles.chipText}>
            {t}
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
    fontWeight: '700',
  },
  chip: {
    borderRadius: radii.md,
    padding: spacing.sm,
    borderWidth: StyleSheet.hairlineWidth,
  },
  chipText: {
    fontSize: typography.sizes.body,
  },
});