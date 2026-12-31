import { StyleSheet, Text, type TextProps } from 'react-native';

import { useSurfaceColors } from '@/components/ui/surfaceTone';
import { typography } from '@/constants/theme';
import { directionStyle } from '@/lib/text/direction';

type Variant = 'hero' | 'title' | 'lead' | 'body' | 'muted' | 'caption';

type Props = Omit<TextProps, 'role'> & {
  variant?: Variant;
};

const VARIANT_COLOR = {
  hero: 'textPrimary',
  title: 'textPrimary',
  lead: 'textPrimary',
  body: 'textSecondary',
  muted: 'textMuted',
  caption: 'textMuted',
} as const;

export function VoxaText({ variant = 'body', style, children, ...rest }: Props) {
  const colors = useSurfaceColors();

  return (
    <Text
      style={[
        styles[variant],
        { color: colors[VARIANT_COLOR[variant]] },
        typeof children === 'string' && directionStyle(children),
        style,
      ]}
      {...rest}>
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  hero: {
    fontSize: typography.sizes.hero,
    fontWeight: '800',
    letterSpacing: -0.8,
    lineHeight: 41,
  },
  title: {
    fontSize: typography.sizes.title,
    fontWeight: '700',
    letterSpacing: -0.4,
    lineHeight: 32,
  },
  lead: {
    fontSize: typography.sizes.lead,
    fontWeight: '500',
    lineHeight: 26,
  },
  body: {
    fontSize: typography.sizes.body,
    fontWeight: '400',
    lineHeight: 24,
  },
  muted: {
    fontSize: typography.sizes.body,
    fontWeight: '400',
    lineHeight: 24,
  },
  caption: {
    fontSize: typography.sizes.caption,
    fontWeight: '500',
    lineHeight: 20,
  },
});
