import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps, ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { VoxaText } from '@/components/ui/VoxaText';
import { palette, spacing } from '@/constants/theme';
import { pointingIcon } from '@/lib/text/direction';

type Props = {
  icon: ComponentProps<typeof Ionicons>['name'];
  label: string;
  value?: string;
  /** Omit for a row whose only control is `accessory`. */
  onPress?: () => void;
  /** Replaces the chevron, for example with a switch. */
  accessory?: ReactNode;
};

/** Icon, label and current value, with a chevron or a single control on the right. */
export function SettingRow({ icon, label, value, onPress, accessory }: Props) {
  const content = (
    <>
      <Ionicons name={icon} size={26} color={palette.textPrimary} />
      <View style={styles.copy}>
        <VoxaText variant="lead" style={styles.label}>
          {label}
        </VoxaText>
        {value ? <VoxaText variant="caption">{value}</VoxaText> : null}
      </View>
      {accessory ??
        (onPress ? <Ionicons name={pointingIcon('chevron-forward')} size={20} color={palette.textPrimary} /> : null)}
    </>
  );

  if (!onPress) return <View style={styles.row}>{content}</View>;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={value ? `${label}, ${value}` : label}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: palette.line,
  },
  pressed: {
    opacity: 0.6,
  },
  copy: {
    flex: 1,
    gap: 2,
  },
  label: {
    fontWeight: '700',
  },
});
