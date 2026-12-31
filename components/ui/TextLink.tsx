import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { useSurfaceColors } from '@/components/ui/surfaceTone';
import { VoxaText } from '@/components/ui/VoxaText';
import { spacing } from '@/constants/theme';

type Props = {
  label: string;
  icon?: ComponentProps<typeof Ionicons>['name'];
  selected?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
  onPress: () => void;
};

/** A small action beside a phrase, in the same style as `HearButton`. */
export function TextLink({ label, icon, selected, disabled, accessibilityLabel, onPress }: Props) {
  const colors = useSurfaceColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled, selected }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.row, (pressed || disabled) && styles.dim]}>
      {icon ? <Ionicons name={icon} size={22} color={colors.textPrimary} /> : null}
      <VoxaText variant="body" style={{ color: colors.textPrimary }}>
        {label}
      </VoxaText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    alignSelf: 'flex-start',
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  dim: {
    opacity: 0.6,
  },
});
