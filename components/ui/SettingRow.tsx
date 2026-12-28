import { Pressable, StyleSheet, View } from 'react-native';

import { VoxaText } from '@/components/ui/VoxaText';
import { colors, spacing } from '@/constants/theme';

type Props = {
  label: string;
  value?: string;
  onPress?: () => void;
};

export function SettingRow({ label, value, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={!onPress}
      onPress={onPress}
      style={styles.row}>
      <View style={styles.copy}>
        <VoxaText variant="lead" style={styles.label}>
          {label}
        </VoxaText>
        {value ? <VoxaText variant="caption">{value}</VoxaText> : null}
      </View>
      {onPress ? (
        <VoxaText variant="lead" style={styles.chevron}>
          ›
        </VoxaText>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
    paddingVertical: spacing.sm,
  },
  copy: {
    flex: 1,
    gap: 2,
  },
  label: {
    color: colors.plum,
    fontWeight: '700',
  },
  chevron: {
    color: colors.plum,
  },
});
