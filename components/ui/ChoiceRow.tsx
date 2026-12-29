import { Pressable, StyleSheet, View } from 'react-native';

import { VoxaText } from '@/components/ui/VoxaText';
import { colors, radii, spacing } from '@/constants/theme';
import { tapHaptic } from '@/lib/ui/haptics';

type Props = {
  label: string;
  selected?: boolean;
  onPress: () => void;
};

export function ChoiceRow({ label, selected = false, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={() => {
        void tapHaptic();
        onPress();
      }}
      style={[styles.row, selected && styles.selected]}>
      <VoxaText variant="lead" style={styles.label}>
        {label}
      </VoxaText>
      <View style={styles.trail}>
        <VoxaText variant="lead" style={styles.mark}>
          {selected ? '✓' : '›'}
        </VoxaText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 60,
    borderRadius: radii.md,
    paddingHorizontal: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  selected: {
    backgroundColor: colors.lavender,
    borderBottomWidth: 0,
  },
  label: {
    color: colors.plum,
    fontWeight: '700',
  },
  trail: {
    minWidth: 24,
    alignItems: 'flex-end',
  },
  mark: {
    color: colors.plum,
  },
});
