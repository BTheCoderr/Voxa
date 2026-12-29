import { ActivityIndicator, Pressable, StyleSheet, Text, type PressableProps, type TextStyle, type ViewStyle } from 'react-native';

import { colors, radii, typography } from '@/constants/theme';
import { useVoxaAppearance } from '@/lib/ui/appearance';
import { tapHaptic } from '@/lib/ui/haptics';

type Variant = 'primary' | 'ghost' | 'subtle';

type Props = PressableProps & {
  title: string;
  variant?: Variant;
  loading?: boolean;
  containerStyle?: ViewStyle;
  textStyle?: TextStyle;
};

export function VoxaButton({
  title,
  variant = 'primary',
  disabled,
  loading,
  containerStyle,
  textStyle,
  onPress,
  ...rest
}: Props) {
  const isDisabled = Boolean(disabled || loading);
  const appearance = useVoxaAppearance();
  const ghostColor = appearance === 'immersive' ? colors.ivory : colors.plum;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: Boolean(loading) }}
      disabled={isDisabled}
      onPress={(event) => {
        void tapHaptic();
        onPress?.(event);
      }}
      style={({ pressed }) => [
        styles.base,
        variant === 'primary' && styles.primary,
        variant === 'ghost' && styles.ghost,
        variant === 'subtle' && (appearance === 'immersive' ? styles.subtleImmersive : styles.subtle),
        pressed && !isDisabled && styles.pressed,
        isDisabled && styles.disabled,
        containerStyle,
      ]}
      {...rest}>
      {loading ? (
        <ActivityIndicator
          color={variant === 'primary' ? colors.plum : appearance === 'immersive' ? colors.apricot : colors.grape}
        />
      ) : (
        <Text
          style={[
            styles.label,
            variant === 'primary' && styles.primaryLabel,
            variant === 'ghost' && styles.ghostLabel,
            variant === 'ghost' && { color: ghostColor },
            variant === 'subtle' && styles.subtleLabel,
            variant === 'subtle' && appearance === 'immersive' && styles.subtleLabelImmersive,
            textStyle,
          ]}>
          {title}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 56,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  primary: {
    backgroundColor: colors.apricot,
  },
  ghost: {
    minHeight: 48,
    backgroundColor: 'transparent',
  },
  subtle: {
    minHeight: 48,
    borderRadius: radii.md,
    backgroundColor: colors.lavender,
  },
  subtleImmersive: {
    minHeight: 48,
    borderRadius: radii.md,
    backgroundColor: colors.panel,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(239, 217, 236, 0.35)',
  },
  label: {
    fontSize: typography.sizes.lead,
    fontWeight: '700',
  },
  primaryLabel: {
    color: colors.plum,
  },
  ghostLabel: {
    color: colors.plum,
    textDecorationLine: 'underline',
  },
  subtleLabel: {
    color: colors.plum,
  },
  subtleLabelImmersive: {
    color: colors.ivory,
  },
  pressed: {
    transform: [{ scale: 0.98 }],
  },
  disabled: {
    opacity: 0.45,
  },
});
