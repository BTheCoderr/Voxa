import AsyncStorage from '@react-native-async-storage/async-storage';

import { trackOnce } from '@/lib/analytics/once';
import { trackEvent } from '@/lib/analytics/track';
import { localDayKey } from '@/lib/progress/streak';
import { retentionDay } from '@/lib/startup/tasks';

const OPENING_KEY = '@voxa/startup/v1/opening';
const FIRST_DAY_KEY = '@voxa/startup/v1/first_day';
const startedAt = Date.now();
let ready = false;

/** Notes that the app is opening. If the note is still there next time, that launch never finished. */
export async function noteOpening(): Promise<void> {
  if (await AsyncStorage.getItem(OPENING_KEY)) trackEvent('startup_unfinished', { launch: 'previous' });
  if (!ready) await AsyncStorage.setItem(OPENING_KEY, '1');
}

/** The first screen is up. Only timing and how the login was restored are sent. */
export function noteReady(login: 'signed_in' | 'signed_out' | 'reconnecting'): void {
  if (ready) return;
  ready = true;
  trackEvent('startup_ready', { ms: Date.now() - startedAt, login });
  void AsyncStorage.removeItem(OPENING_KEY).catch(() => undefined);
}

export function reportStartupProblem(task: string, error?: unknown): void {
  trackEvent('startup_problem', { task, error: error instanceof Error ? error.name : 'timeout' });
}

export async function trackRetention(): Promise<void> {
  const today = localDayKey();
  const firstDay = await AsyncStorage.getItem(FIRST_DAY_KEY);
  if (!firstDay) {
    await AsyncStorage.setItem(FIRST_DAY_KEY, today);
    return;
  }
  const day = retentionDay(firstDay, today);
  if (day) await trackOnce(`retention_day_${day}`);
}
