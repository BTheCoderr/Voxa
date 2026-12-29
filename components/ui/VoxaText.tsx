import { Text, type TextProps } from 'react-native';

import { colors, palette, typography } from '@/constants/theme';
import { useVoxaAppearance } from '@/lib/ui/appearance';

type Variant = 'hero' | 'title' | 'lead' | 'body' | 'muted' | 'caption';

type Props = Omit<TextProps, 'role'> & {
  variant?: Variant;
  tone?: 'default' | 'onDark';
};

export function VoxaText({ variant = 'body', tone = 'default', style, children, ...rest }: Props) {
  const appearance = useVoxaAppearance();
  const onDark = tone === 'onDark' || appearance === 'immersive';
  const softOnDark = onDark && (variant === 'muted' || variant === 'caption' || variant === 'lead');
  const mapped = {
    hero: styles.hero,
    title: styles.title,
    lead: styles.lead,
    body: styles.body,
    muted: styles.muted,
    caption: styles.caption,
  }[variant];

  return (
    <Text
      allowFontScaling
      style={[mapped, onDark ? styles.onDark : null, softOnDark ? styles.onDarkSoft : null, style]}
      {...rest}>
      {children}
    </Text>
  );
}

const wrapSafe = {
  flexShrink: 1,
  maxWidth: '100%' as const,
};

const styles = {
  hero: {
    ...wrapSafe,
    color: palette.textPrimary,
    fontSize: typography.sizes.hero,
    fontWeight: '800' as const,
    letterSpacing: -1.4,
    lineHeight: typography.lineHeight.hero,
  },
  title: {
    ...wrapSafe,
    color: palette.textPrimary,
    fontSize: typography.sizes.title,
    fontWeight: '700' as const,
    letterSpacing: -0.4,
    lineHeight: typography.lineHeight.title,
  },
  lead: {
    ...wrapSafe,
    color: palette.textSecondary,
    fontSize: typography.sizes.lead,
    fontWeight: '400' as const,
    lineHeight: typography.lineHeight.lead,
  },
  body: {
    ...wrapSafe,
    color: palette.textSecondary,
    fontSize: typography.sizes.body,
    fontWeight: '400' as const,
    lineHeight: typography.lineHeight.body,
  },
  muted: {
    ...wrapSafe,
    color: palette.textMuted,
    fontSize: typography.sizes.body,
    fontWeight: '400' as const,
    lineHeight: typography.lineHeight.body,
  },
  caption: {
    ...wrapSafe,
    color: palette.textMuted,
    fontSize: typography.sizes.caption,
    fontWeight: '500' as const,
    lineHeight: typography.lineHeight.caption,
  },
  onDark: {
    color: colors.ivory,
  },
  onDarkSoft: {
    color: colors.lavender,
  },
};
