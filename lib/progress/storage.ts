import AsyncStorage from '@react-native-async-storage/async-storage';

import { currentStreak, localDayKey, nextStreak } from '@/lib/progress/streak';

const XP_KEY = '@voxa/progress/v1/xp';
const STREAK_KEY = '@voxa/progress/v1/streak';
const LAST_DAY_KEY = '@voxa/progress/v1/last_yyyy_mm_dd';

export type LocalProgressSnapshot = {
  xp: number;
  streak: number;
  lastDay: string | null;
};

export async function loadLocalProgress(): Promise<LocalProgressSnapshot> {
  const [xpRaw, streakRaw, lastDay] = await Promise.all([
    AsyncStorage.getItem(XP_KEY),
    AsyncStorage.getItem(STREAK_KEY),
    AsyncStorage.getItem(LAST_DAY_KEY),
  ]);

  return {
    xp: xpRaw ? Number(xpRaw) : 0,
    streak: currentStreak(streakRaw ? Number(streakRaw) : 0, lastDay),
    lastDay,
  };
}

/**
 * Call when a speaking session completes successfully.
 * MVP: local-first. Later: sync to Supabase profiles + idempotent server ledger.
 */
export async function recordSessionCompleted(xpDelta: number): Promise<LocalProgressSnapshot> {
  const today = localDayKey();
  const prev = await loadLocalProgress();

  const streak = nextStreak(prev.streak, prev.lastDay, today);
  const nextXp = Math.max(0, prev.xp + xpDelta);

  await Promise.all([
    AsyncStorage.setItem(XP_KEY, String(nextXp)),
    AsyncStorage.setItem(STREAK_KEY, String(streak)),
    AsyncStorage.setItem(LAST_DAY_KEY, today),
  ]);

  return { xp: nextXp, streak, lastDay: today };
}

/** Sync device cache to match Supabase (signed-in source of truth). */
export async function writeLocalProgressMirror(snapshot: LocalProgressSnapshot): Promise<void> {
  await Promise.all([
    AsyncStorage.setItem(XP_KEY, String(snapshot.xp)),
    AsyncStorage.setItem(STREAK_KEY, String(snapshot.streak)),
    snapshot.lastDay
      ? AsyncStorage.setItem(LAST_DAY_KEY, snapshot.lastDay)
      : AsyncStorage.removeItem(LAST_DAY_KEY),
  ]);
}
