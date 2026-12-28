/**
 * Voxa design tokens: warm ivory by default, Deep Plum for immersive moments.
 * Flat surfaces, generous spacing, one apricot action per view.
 */

/** The five approved brand colors. Everything else in `palette` is derived from these. */
export const brand = {
  plum: '#301938',
  ivory: '#FFFAF1',
  apricot: '#FFAB72',
  lavender: '#EFD9EC',
  grape: '#702C86',
} as const;

export const palette = {
  canvas: brand.ivory,
  /** Card surface on the ivory canvas (lavender tint). */
  panel: '#F8ECF0',
  /** Items nested inside a panel, and text inputs. */
  fill: brand.ivory,
  /** Selected chips, badges and the learner's own messages. */
  selected: brand.lavender,
  line: '#DCC8D9',
  /** Outlines that identify a control need 3:1 against ivory. */
  controlLine: '#8F788F',
  accent: brand.grape,
  accentLine: '#BC94C4',
  action: brand.apricot,
  onAction: brand.plum,
  textPrimary: brand.plum,
  textSecondary: '#4F3A57',
  textMuted: '#6B5672',
  danger: '#A32432',
} as const;

/** Text and line colors for content that sits directly on plum. */
export const plumPalette = {
  canvas: brand.plum,
  line: '#6B4A70',
  controlLine: '#998399',
  accent: brand.apricot,
  textPrimary: brand.ivory,
  textSecondary: brand.lavender,
  textMuted: '#D3BCD3',
} as const;

export const radii = {
  sm: 10,
  md: 16,
  lg: 22,
  xl: 22,
  full: 9999,
} as const;

export const spacing = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 36,
} as const;

/** Space below the status bar for the floating back button on screens with a transparent header. */
export const TRANSPARENT_HEADER_HEIGHT = 48;

export const typography = {
  sizes: {
    caption: 14,
    body: 17,
    lead: 19,
    title: 26,
    hero: 36,
  },
} as const;
