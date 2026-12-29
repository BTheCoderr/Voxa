import { colors } from '@/constants/theme';
import { useVoxaAppearance } from '@/lib/ui/appearance';

/** WCAG-oriented accents and fills for ivory (browse) vs plum (practice) contexts. */
export const lightSurface = {
  accent: colors.grape,
  accentText: colors.grape,
  spinner: colors.grape,
  pillBg: 'rgba(112, 44, 134, 0.1)',
  pillBorder: 'rgba(112, 44, 134, 0.28)',
  chipActiveBg: colors.lavender,
  link: colors.grape,
  danger: colors.error,
  inputBg: colors.ivory,
  inputBorder: 'rgba(48, 25, 56, 0.22)',
  inputText: colors.plum,
  bubbleUserBg: 'rgba(112, 44, 134, 0.12)',
  bubbleUserBorder: 'rgba(112, 44, 134, 0.32)',
  bubbleAssistantBg: colors.lavender,
  bubbleAssistantBorder: 'rgba(48, 25, 56, 0.14)',
  correctionBg: 'rgba(239, 217, 236, 0.65)',
  correctionBorder: 'rgba(48, 25, 56, 0.16)',
} as const;

export const immersiveSurface = {
  accent: colors.apricot,
  accentText: colors.apricot,
  spinner: colors.apricot,
  pillBg: 'rgba(255, 171, 114, 0.14)',
  pillBorder: 'rgba(255, 171, 114, 0.42)',
  chipActiveBg: colors.panel,
  link: colors.apricot,
  danger: colors.onDarkError,
  inputBg: colors.panel,
  inputBorder: 'rgba(239, 217, 236, 0.38)',
  inputText: colors.ivory,
  bubbleUserBg: 'rgba(255, 171, 114, 0.2)',
  bubbleUserBorder: 'rgba(255, 171, 114, 0.55)',
  bubbleAssistantBg: colors.panel,
  bubbleAssistantBorder: 'rgba(239, 217, 236, 0.32)',
  correctionBg: 'rgba(239, 217, 236, 0.1)',
  correctionBorder: 'rgba(239, 217, 236, 0.35)',
} as const;

export type ThemeSurface = typeof lightSurface | typeof immersiveSurface;

export function surfaceForAppearance(appearance: 'light' | 'immersive'): ThemeSurface {
  return appearance === 'immersive' ? immersiveSurface : lightSurface;
}

export function useThemeSurface(): ThemeSurface {
  return surfaceForAppearance(useVoxaAppearance());
}