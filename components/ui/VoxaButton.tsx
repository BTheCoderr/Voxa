import { Pressable, StyleSheet, Text, type PressableProps, type TextStyle, type ViewStyle } from 'react-native';

import { useSurfaceColors } from '@/components/ui/surfaceTone';
import { palette, radii, typography } from '@/constants/theme';

type Variant = 'primary' | 'ghost' | 'subtle';

type Props = PressableProps & {
  title: string;
  variant?: Variant;
  containerStyle?: ViewStyle;
  textStyle?: TextStyle;
};

export function VoxaButton({
  title,
  variant = 'primary',
  disabled,
  containerStyle,
  textStyle,
  ...rest
}: Props) {
  const colors = useSurfaceColors();
  const isDisabled = Boolean(disabled);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled }}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        variant === 'ghost' && { borderColor: colors.controlLine },
        pressed && !isDisabled && styles.pressed,
        isDisabled && styles.disabled,
        containerStyle,
      ]}
      {...rest}>
      <Text
        style={[
          styles.label,
          variant === 'ghost' && { color: colors.textPrimary },
          textStyle,
        ]}>
        {title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 48,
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
  subtle: {
    backgroundColor: palette.selected,
  },
  label: {
    color: palette.onAction,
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
