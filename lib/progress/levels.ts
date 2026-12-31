import { t } from '../i18n/core.ts';

export type CoachLevel = {
  name: string;
  minXp: number;
  nextXp: number | null;
  message: string;
};

const LEVELS: CoachLevel[] = [
  { name: t('Foundation'), minXp: 0, nextXp: 100, message: t('Build the habit and get comfortable responding.') },
  { name: t('Momentum'), minXp: 100, nextXp: 300, message: t('Keep conversations moving with less hesitation.') },
  { name: t('Flow'), minXp: 300, nextXp: 700, message: t('Stretch your range and recover smoothly.') },
  { name: t('Range'), minXp: 700, nextXp: 1500, message: t('Handle more tones, contexts, and pressure.') },
  { name: t('Presence'), minXp: 1500, nextXp: null, message: t('Stay sharp by practicing real-world situations.') },
];

export function getCoachLevel(xpRaw: number): {
  current: CoachLevel;
  next: CoachLevel | null;
  progress: number;
  remainingXp: number;
} {
  const xp = Math.max(0, Math.floor(xpRaw || 0));
  let current: CoachLevel = LEVELS[0]!;

  for (const level of LEVELS) {
    if (xp >= level.minXp) current = level;
  }

  const currentIndex = LEVELS.indexOf(current);
  const next = LEVELS[currentIndex + 1] ?? null;

  if (!next) {
    return { current, next: null, progress: 1, remainingXp: 0 };
  }

  const span = Math.max(1, next.minXp - current.minXp);
  const into = Math.max(0, xp - current.minXp);

  return {
    current,
    next,
    progress: Math.min(1, into / span),
    remainingXp: Math.max(0, next.minXp - xp),
  };
}
