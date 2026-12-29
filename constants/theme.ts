/**
 * Voxa design tokens: warm ivory by default, night plum in dark mode, Deep Plum for immersive moments.
 * Flat surfaces, generous spacing, one apricot action per view.
 */

import { adaptiveColor } from '@/constants/adaptiveColor';

/** The five approved brand colors. Everything else in `palette` is derived from these. */
export const brand = {
  plum: '#301938',
  ivory: '#FFFAF1',
  apricot: '#FFAB72',
  lavender: '#EFD9EC',
  grape: '#702C86',
} as const;

/** Canvas in system dark mode. */
const night = '#210F26';

/** Everyday surfaces. Follows the system appearance on iOS. */
export const palette = {
  canvas: adaptiveColor(brand.ivory, night),
  /** Card surface on the canvas. */
  panel: adaptiveColor('#F8ECF0', '#412344'),
  /** Items nested inside a panel, and text inputs. */
  fill: adaptiveColor(brand.ivory, brand.plum),
  line: adaptiveColor('#DCC8D9', '#5E4263'),
  /** Outlines that identify a control need 3:1 against the canvas. */
  controlLine: adaptiveColor('#8F788F', '#998399'),
  accent: adaptiveColor(brand.grape, brand.lavender),
  textPrimary: adaptiveColor(brand.plum, brand.ivory),
  textSecondary: adaptiveColor('#4F3A57', brand.lavender),
  textMuted: adaptiveColor('#6B5672', '#D3BCD3'),
  danger: adaptiveColor('#A32432', '#FFB6BC'),
  action: brand.apricot,
  onAction: brand.plum,
  /** Selected chips, badges and the learner's own messages stay lavender in both appearances. */
  selected: brand.lavender,
  onSelected: brand.plum,
  selectedAccent: brand.grape,
  selectedLine: '#BC94C4',
} as const;

/** Text and line colors on lavender, which looks the same in both appearances. */
export const lavenderPalette = {
  canvas: brand.lavender,
  line: '#BC94C4',
  controlLine: '#8F788F',
  accent: brand.grape,
  textPrimary: brand.plum,
  textSecondary: '#4F3A57',
  textMuted: '#5F4A66',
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
  sm: 12,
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
