/**
 * Voxa design tokens — approved plum / ivory / apricot identity.
 * Legacy palette keys remain so existing screens inherit the new system.
 */

export const colors = {
  plum: '#301938',
  ivory: '#FFFAF1',
  apricot: '#FFAB72',
  lavender: '#EFD9EC',
  grape: '#702C86',
  night: '#210F26',
  panel: '#412344',
  line: '#998399',
  error: '#A32432',
  onDarkError: '#FFB6BC',
} as const;

export const palette = {
  void: colors.ivory,
  deepIndigo: colors.lavender,
  indigo: colors.panel,
  electricBlue: colors.grape,
  /** @deprecated Use `colors.grape` on ivory or `immersive.accent` on plum — legacy alias */
  cyan: colors.grape,
  cyanMuted: 'rgba(112, 44, 134, 0.28)',
  pillBg: 'rgba(112, 44, 134, 0.1)',
  pillBgStrong: 'rgba(112, 44, 134, 0.14)',
  frost: 'rgba(48, 25, 56, 0.06)',
  frostStrong: 'rgba(48, 25, 56, 0.14)',
  textPrimary: colors.plum,
  textSecondary: 'rgba(48, 25, 56, 0.72)',
  textMuted: 'rgba(48, 25, 56, 0.48)',
  danger: colors.error,
  success: colors.grape,
} as const;

export const immersive = {
  canvas: colors.plum,
  panel: colors.panel,
  text: colors.ivory,
  muted: colors.lavender,
  accent: colors.apricot,
} as const;

export const gradients = {
  background: [colors.ivory, colors.ivory, colors.ivory] as const,
  accent: [colors.apricot, colors.apricot] as const,
  orb: [colors.apricot, '#FF7051', colors.grape] as const,
};

export const radii = {
  sm: 12,
  md: 16,
  lg: 22,
  xl: 28,
  full: 99,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const typography = {
  fontFamily: {
    regular: undefined as string | undefined,
    medium: undefined as string | undefined,
    semibold: undefined as string | undefined,
  },
  sizes: {
    caption: 14,
    body: 17,
    lead: 18,
    title: 26,
    hero: 36,
  },
  lineHeight: {
    caption: 20,
    body: 24,
    lead: 24,
    title: 32,
    hero: 41,
  },
} as const;

export const motion = {
  press: 90,
  fade: 180,
  push: 260,
  wave: 2600,
} as const;

export const voxaNavTheme = {
  dark: false,
  colors: {
    primary: colors.grape,
    background: colors.ivory,
    card: colors.ivory,
    text: colors.plum,
    border: colors.line,
    notification: colors.apricot,
  },
  fonts: {
    regular: { fontFamily: typography.fontFamily.regular, fontWeight: '400' as const },
    medium: { fontFamily: typography.fontFamily.medium, fontWeight: '500' as const },
    bold: { fontFamily: typography.fontFamily.semibold, fontWeight: '700' as const },
    heavy: { fontFamily: typography.fontFamily.semibold, fontWeight: '700' as const },
  },
};
