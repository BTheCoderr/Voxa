import { ActivityIndicator, Pressable, StyleSheet, Text, type PressableProps, type TextStyle, type ViewStyle } from 'react-native';

import { useSurfaceColors } from '@/components/ui/surfaceTone';
import { palette, radii, typography } from '@/constants/theme';
import { isRightToLeft } from '@/lib/text/direction';

type Variant = 'primary' | 'ghost' | 'subtle' | 'plain';

type Props = PressableProps & {
  title: string;
  variant?: Variant;
  /** Shows a spinner beside the title and blocks repeat taps. */
  loading?: boolean;
  containerStyle?: ViewStyle;
  textStyle?: TextStyle;
};

export function VoxaButton({
  title,
  variant = 'primary',
  loading = false,
  disabled,
  containerStyle,
  textStyle,
  ...rest
}: Props) {
  const colors = useSurfaceColors();
  const isDisabled = Boolean(disabled) || loading;
  const labelColor = variant === 'ghost' || variant === 'plain' ? colors.textPrimary : palette.onAction;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        variant === 'ghost' && { borderColor: colors.controlLine },
        pressed && !isDisabled && styles.pressed,
        isDisabled && !loading && styles.disabled,
        containerStyle,
      ]}
      {...rest}>
      {loading ? <ActivityIndicator color={labelColor} /> : null}
      <Text
        style={[
          styles.label,
          { color: labelColor },
          textStyle,
          isRightToLeft(title) && styles.rtl,
        ]}>
        {title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 48,
    flexDirection: 'row',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: {
    minHeight: 56,
    backgroundColor: palette.action,
  },
  ghost: {
    borderWidth: 1,
  },
  plain: {},
  rtl: {
    writingDirection: 'rtl',
  },
  subtle: {
    backgroundColor: palette.selected,
  },
  label: {
    fontSize: typography.sizes.body,
    fontWeight: '700',
    textAlign: 'center',
  },
  pressed: {
    transform: [{ scale: 0.98 }],
  },
  disabled: {
    opacity: 0.45,
  },
});
