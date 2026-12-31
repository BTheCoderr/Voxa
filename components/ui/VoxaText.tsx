import { Children, type ReactNode } from 'react';
import { StyleSheet, Text, type TextProps } from 'react-native';

import { useSurfaceColors } from '@/components/ui/surfaceTone';
import { typography } from '@/constants/theme';
import { directionStyle, isRightToLeft, tidyText } from '@/lib/text/direction';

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

/** The words inside one `VoxaText`, leaving out nested elements, which have their own. */
const plainText = (children: ReactNode): string =>
  Children.toArray(children)
    .filter((child) => typeof child === 'string' || typeof child === 'number')
    .join('');

export function VoxaText({ variant = 'body', style, children, ...rest }: Props) {
  const colors = useSurfaceColors();
  const text = plainText(children);
  const direction = directionStyle(text);
  const only = Children.toArray(children).every((child) => typeof child === 'string' || typeof child === 'number');

  return (
    <Text
      style={[
        styles[variant],
        { color: colors[VARIANT_COLOR[variant]] },
        direction,
        style,
        // Last, because a label's own spacing would pull Arabic letters apart.
        direction?.letterSpacing === 0 && styles.joined,
      ]}
      {...rest}>
      {only ? tidyText(text) : Children.map(children, (child) => (typeof child === 'string' ? tidyText(child, isRightToLeft(text)) : child))}
    </Text>
  );
}

const styles = StyleSheet.create({
  joined: {
    letterSpacing: 0,
  },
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
