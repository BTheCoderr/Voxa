/**
 * Decides which measurements may leave the phone. Only names, numbers and fixed words listed here can
 * pass, so nothing a person said or wrote can. Free of React Native imports for tests.
 */

/** Each value a measurement may carry. Anything else is left out. */
const WORD = /^[a-z][a-z0-9_]{0,39}$/;
const LOCALE = /^[a-z]{2,3}(-[A-Z]{2})?$/;
const SCREENS = ['welcome', 'home', 'library', 'progress', 'lesson_map', 'practice', 'history'] as const;
export type MeasuredScreen = (typeof SCREENS)[number];

type Rule = RegExp | readonly string[] | 'boolean';
const allowed = (rule: Rule, value: unknown) =>
  rule === 'boolean'
    ? typeof value === 'boolean'
    : typeof value === 'string' && (rule instanceof RegExp ? rule.test(value) : rule.includes(value));

/** `always`: rare enough to send every time. The others are sent for a share of app openings. */
export const TIMINGS = {
  startup: { perDay: 10, always: true, details: { measured_from: ['runtime', 'javascript'] } },
  startup_usable: { perDay: 10, always: true, details: { screen: SCREENS, measured_from: ['runtime', 'javascript'] } },
  screen: { perDay: 40, always: false, details: { screen: SCREENS } },
  ai_reply: { perDay: 40, always: false, details: { kind: ['practice', 'review', 'explain'], learning_path: WORD, used_fallback: 'boolean' } },
  voice_playback: { perDay: 40, always: false, details: { cached: 'boolean', learning_path: WORD } },
  dictation_start: { perDay: 20, always: false, details: { locale: LOCALE } },
  dictation_finish: { perDay: 20, always: false, details: { locale: LOCALE } },
  paywall: { perDay: 10, always: true, details: { placement: WORD } },
} as const satisfies Record<string, { perDay: number; always: boolean; details: Record<string, Rule> }>;
export type Timing = keyof typeof TIMINGS;

export const COUNTS = {
  network_failure: { perDay: 20, gapMs: 60_000, details: { service: ['coach', 'voice', 'account'], reason: WORD } },
  practice_interrupted: { perDay: 10, gapMs: 0, details: { waiting_for_coach: 'boolean' } },
  practice_returned: { perDay: 10, gapMs: 0, details: { away: ['under_1_min', '1_to_10_min', 'over_10_min'] } },
} as const satisfies Record<string, { perDay: number; gapMs: number; details: Record<string, Rule> }>;
export type Count = keyof typeof COUNTS;

export type Details = Record<string, string | boolean | undefined>;
type Properties = Record<string, string | number | boolean>;
type DayCounts = { day: string; counts: Record<string, number> };

/** Longer than any request can take. A bigger number means that the phone was asleep. */
const LONGEST_MS = 5 * 60_000;
const REMEMBER = 50;

export function percentile(values: readonly number[], share: number): number | null {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.max(0, Math.ceil(share * sorted.length) - 1)]!;
}

/** How long the coach took to answer in a practice, in words that a chart can compare. */
export function speedOf(aiMedianMs: number | null): 'fast' | 'medium' | 'slow' | 'unknown' {
  if (aiMedianMs === null) return 'unknown';
  if (aiMedianMs < 3_000) return 'fast';
  return aiMedianMs < 8_000 ? 'medium' : 'slow';
}

function keepAllowed(rules: Record<string, Rule>, details: Details): Properties {
  const kept: Properties = {};
  for (const [name, rule] of Object.entries(rules)) {
    const value = details[name];
    if (value !== undefined && allowed(rule, value)) kept[name] = value;
  }
  return kept;
}

export function readSampleRate(raw: string | undefined, fallback: number): number {
  const rate = raw?.trim() ? Number(raw) : NaN;
  return rate >= 0 && rate <= 1 ? rate : fallback;
}

export type Recorder = ReturnType<typeof createRecorder>;

export function createRecorder({
  send,
  sampleRate,
  random = Math.random,
  now = Date.now,
  today,
  save,
}: {
  send: (event: string, properties: Properties) => void;
  sampleRate: number;
  random?: () => number;
  now?: () => number;
  today: () => string;
  save?: (state: DayCounts) => void;
}) {
  // Chosen once per opening, so a chosen opening is measured from start to end.
  const sampled = random() < sampleRate;
  let sent: DayCounts = { day: today(), counts: {} };
  // Saving waits for what was stored earlier, or it would overwrite that.
  let restored = false;
  const lastSent = new Map<string, number>();
  let practice = { ai: [] as number[], failures: 0, interruptions: 0 };
  let startupMs: number | null = null;
  let paywallMs: number | null = null;

  /** False once today's share is used up. */
  function take(name: string, perDay: number): boolean {
    const day = today();
    if (sent.day !== day) sent = { day, counts: {} };
    const used = sent.counts[name] ?? 0;
    if (used >= perDay) return false;
    sent.counts[name] = used + 1;
    if (restored) save?.(sent);
    return true;
  }

  return {
    /** Adds what earlier openings already sent today. */
    restore(earlier: unknown) {
      restored = true;
      const { counts, day } = (earlier ?? {}) as Partial<DayCounts>;
      if (day !== sent.day || !counts || typeof counts !== 'object') return;
      for (const [name, used] of Object.entries(counts)) {
        if (typeof used === 'number' && used > 0) sent.counts[name] = (sent.counts[name] ?? 0) + used;
      }
    },

    timing(name: Timing, ms: number, ok: boolean, details: Details = {}, reason?: string) {
      if (!Number.isFinite(ms) || ms < 0 || ms > LONGEST_MS) return;
      const value = Math.round(ms);
      if (ok) {
        // A recap takes longer by nature, so only the conversation itself says how quick it felt.
        if (name === 'ai_reply' && details.kind === 'practice') practice.ai = [...practice.ai, value].slice(-REMEMBER);
        if (name === 'startup_usable') startupMs = value;
        if (name === 'paywall') paywallMs = value;
      }
      const { always, details: rules, perDay } = TIMINGS[name];
      if ((!always && !sampled) || !take(name, perDay)) return;
      send('perf_timing', {
        metric: name,
        ms: value,
        ok,
        sample_rate: always ? 1 : sampleRate,
        ...keepAllowed(rules, details),
        ...(!ok && reason && WORD.test(reason) ? { reason } : {}),
      });
    },

    count(name: Count, details: Details = {}) {
      if (name === 'network_failure') practice.failures += 1;
      if (name === 'practice_interrupted') practice.interruptions += 1;
      const { details: rules, gapMs, perDay } = COUNTS[name];
      const kept = keepAllowed(rules, details);
      const key = `${name}:${JSON.stringify(kept)}`;
      const last = lastSent.get(key);
      // A phone without a connection fails over and over. Once a minute is enough to see it.
      if (last !== undefined && now() - last < gapMs) return;
      if (!take(name, perDay)) return;
      lastSent.set(key, now());
      send(name, kept);
    },

    startPractice() {
      practice = { ai: [], failures: 0, interruptions: 0 };
    },

    /** Goes along with a milestone, so a chart can compare quick and slow experiences. */
    summary(): Properties {
      const median = percentile(practice.ai, 0.5);
      return {
        perf_speed: speedOf(median),
        ...(median === null ? {} : { perf_ai_median_ms: median, perf_ai_slowest_ms: Math.max(...practice.ai) }),
        perf_failures: practice.failures,
        perf_interruptions: practice.interruptions,
        ...(startupMs === null ? {} : { perf_startup_ms: startupMs }),
        ...(paywallMs === null ? {} : { perf_paywall_ms: paywallMs }),
      };
    },
  };
}
