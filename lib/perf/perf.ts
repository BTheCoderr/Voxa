import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { trackEvent } from '@/lib/analytics/track';
import { createRecorder, readSampleRate, type Details, type MeasuredScreen, type Timing } from '@/lib/perf/recorder';
import { localDayKey } from '@/lib/progress/streak';

const SENT_KEY = '@voxa/perf/v1/sent_today';
/** The share of app openings that send screen, coach, voice and dictation timings. */
const SAMPLE_RATE = readSampleRate(process.env.EXPO_PUBLIC_PERF_SAMPLE_RATE, 0.5);

/** Performance measurements. They never hold words, recordings, addresses or anything about the account. */
export const perf = createRecorder({
  sampleRate: SAMPLE_RATE,
  send: trackEvent,
  today: localDayKey,
  save: (state) => void AsyncStorage.setItem(SENT_KEY, JSON.stringify(state)).catch(() => undefined),
});

/** Adds today's earlier measurements to the daily limit. */
export async function startPerf(): Promise<void> {
  let earlier: unknown = null;
  try {
    earlier = JSON.parse((await AsyncStorage.getItem(SENT_KEY)) ?? 'null');
  } catch {
    // Unreadable: today starts again from zero.
  }
  perf.restore(earlier);
}

const clock = () => globalThis.performance?.now?.() ?? Date.now();
const scriptStart = clock();

// Time in the background isn't waiting time, so a measurement that spans it is thrown away.
let timesAway = AppState.currentState === 'background' ? 1 : 0;
const startedInBackground = timesAway > 0;
AppState.addEventListener('change', (state) => {
  if (state === 'background') timesAway += 1;
});

export type Timer = { end: (ok: boolean, details?: Details, reason?: string) => void };

export function startTimer(name: Timing, fixed: Details = {}): Timer {
  const startedAt = clock();
  const awayBefore = timesAway;
  let ended = false;
  return {
    end(ok, details = {}, reason) {
      if (ended) return;
      ended = true;
      if (timesAway === awayBefore) perf.timing(name, clock() - startedAt, ok, { ...fixed, ...details }, reason);
    },
  };
}

/** React Native notes when it began loading, which is earlier than any of our own code. */
function openedAt(): { at: number; from: 'runtime' | 'javascript' } {
  try {
    const { rnStartupTiming } = globalThis.performance as unknown as {
      rnStartupTiming?: { initializeRuntimeStart?: number | null };
    };
    const at = rnStartupTiming?.initializeRuntimeStart;
    if (typeof at === 'number' && at > 0 && at <= scriptStart) return { at, from: 'runtime' };
  } catch {
    // Older or other platforms don't have it.
  }
  return { at: scriptStart, from: 'javascript' };
}

function noteStartup(name: 'startup' | 'startup_usable', details: Details = {}): void {
  if (startedInBackground || timesAway > 0) return;
  const { at, from } = openedAt();
  perf.timing(name, clock() - at, true, { ...details, measured_from: from });
}

let shown = false;

/** The first frame after the login was restored. */
export function noteFirstScreen(): void {
  if (shown) return;
  shown = true;
  noteStartup('startup');
}

let usable = false;

/** Measures from opening a screen until it shows its content. Leaving before that counts as not ok. */
export function useScreenReady(screen: MeasuredScreen, ready: boolean): void {
  const [timer] = useState(() => startTimer('screen', { screen }));
  useEffect(() => {
    if (!ready) return;
    timer.end(true);
    if (usable) return;
    usable = true;
    noteStartup('startup_usable', { screen });
  }, [ready, screen, timer]);
  useEffect(() => () => timer.end(false, {}, 'left'), [timer]);
}

/** Counts leaving the app in the middle of a practice, and how long until they were back. */
export function usePracticeInterruptions(active: boolean, waitingForCoach: boolean): void {
  const waiting = useRef(waitingForCoach);
  useEffect(() => {
    waiting.current = waitingForCoach;
  }, [waitingForCoach]);
  useEffect(() => {
    if (!active) return;
    let leftAt: number | null = null;
    const watch = AppState.addEventListener('change', (state) => {
      if (state === 'background' && leftAt === null) {
        leftAt = Date.now();
        perf.count('practice_interrupted', { waiting_for_coach: waiting.current });
      } else if (state === 'active' && leftAt !== null) {
        const minutes = (Date.now() - leftAt) / 60_000;
        leftAt = null;
        perf.count('practice_returned', { away: minutes < 1 ? 'under_1_min' : minutes <= 10 ? '1_to_10_min' : 'over_10_min' });
      }
    });
    return () => watch.remove();
  }, [active]);
}
