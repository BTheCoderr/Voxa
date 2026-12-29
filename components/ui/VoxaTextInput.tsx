import { StyleSheet, TextInput, type TextInputProps } from 'react-native';

import { colors, radii, spacing, typography } from '@/constants/theme';
import { useThemeSurface } from '@/lib/ui/surfaces';

type Props = TextInputProps;

export function VoxaTextInput({ style, placeholderTextColor, ...rest }: Props) {
  const surface = useThemeSurface();
  return (
    <TextInput
      placeholderTextColor={placeholderTextColor ?? colors.line}
      style={[
        styles.base,
        {
          backgroundColor: surface.inputBg,
          borderColor: surface.inputBorder,
          color: surface.inputText,
        },
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 48,
    maxHeight: 140,
    borderRadius: radii.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderWidth: StyleSheet.hairlineWidth,
    fontSize: typography.sizes.body,
    fontWeight: '600',
    lineHeight: typography.lineHeight.body,
  },
});