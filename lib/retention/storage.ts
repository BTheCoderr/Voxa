import AsyncStorage from '@react-native-async-storage/async-storage';

import type { EngagementState } from '@/lib/retention/engagement';
import { localDayKey } from '@/lib/retention/time';

const PREFIX = '@voxa/retention/v2/';

const FIRST_OPEN_KEY = `${PREFIX}first_open_day`;
const FIRST_PRACTICE_KEY = `${PREFIX}first_practice_day`;
const FIRST_INTERACTION_KEY = `${PREFIX}first_meaningful_ms`;
const MILESTONE_PREFIX = `${PREFIX}milestone/`;
const REMINDER_PREFS_KEY = `${PREFIX}reminder_prefs`;
const REMINDER_STATS_KEY = `${PREFIX}reminder_stats`;
const UNFINISHED_KEY = `${PREFIX}unfinished`;
const DEV_ENGAGEMENT_OVERRIDE_KEY = `${PREFIX}dev_engagement_override`;

export type ReminderPrefs = {
  pushOptIn: boolean;
  hour: number;
  minute: number;
  quietStartHour: number;
  quietEndHour: number;
  inAppNudgesEnabled: boolean;
};

export type ReminderStats = {
  consecutiveIgnores: number;
  lastSentDayKey: string | null;
  lastOpenedDayKey: string | null;
  rotationIndex: number;
  practiceAfterReminderCount: number;
  remindersSentCount: number;
};

export type UnfinishedPractice = {
  scenarioId: string;
  scenarioTitle: string;
  conversationId?: string | null;
  mode: 'voice' | 'text';
  startedAt: string;
  learningPath?: string;
};

const DEFAULT_REMINDER_PREFS: ReminderPrefs = {
  pushOptIn: false,
  hour: 18,
  minute: 30,
  quietStartHour: 22,
  quietEndHour: 8,
  inAppNudgesEnabled: true,
};

const DEFAULT_REMINDER_STATS: ReminderStats = {
  consecutiveIgnores: 0,
  lastSentDayKey: null,
  lastOpenedDayKey: null,
  rotationIndex: 0,
  practiceAfterReminderCount: 0,
  remindersSentCount: 0,
};

async function readJson<T>(key: string, fallback: T): Promise<T> {
  const raw = await AsyncStorage.getItem(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function ensureFirstOpenRecorded(now = new Date()): Promise<string> {
  const existing = await AsyncStorage.getItem(FIRST_OPEN_KEY);
  if (existing) return existing;
  const day = localDayKey(now);
  await AsyncStorage.setItem(FIRST_OPEN_KEY, day);
  return day;
}

export async function getFirstOpenDay(): Promise<string | null> {
  return AsyncStorage.getItem(FIRST_OPEN_KEY);
}

export async function recordFirstPracticeDay(now = new Date()): Promise<boolean> {
  const existing = await AsyncStorage.getItem(FIRST_PRACTICE_KEY);
  if (existing) return false;
  await AsyncStorage.setItem(FIRST_PRACTICE_KEY, localDayKey(now));
  return true;
}

export async function getFirstPracticeDay(): Promise<string | null> {
  return AsyncStorage.getItem(FIRST_PRACTICE_KEY);
}

export async function recordTimeToFirstMeaningfulInteraction(ms: number): Promise<boolean> {
  const existing = await AsyncStorage.getItem(FIRST_INTERACTION_KEY);
  if (existing) return false;
  await AsyncStorage.setItem(FIRST_INTERACTION_KEY, String(Math.max(0, Math.round(ms))));
  return true;
}

export async function getTimeToFirstMeaningfulInteractionMs(): Promise<number | null> {
  const raw = await AsyncStorage.getItem(FIRST_INTERACTION_KEY);
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

export async function wasRetentionMilestoneFired(name: string): Promise<boolean> {
  const v = await AsyncStorage.getItem(`${MILESTONE_PREFIX}${name}`);
  return v === '1';
}

export async function markRetentionMilestoneFired(name: string): Promise<void> {
  await AsyncStorage.setItem(`${MILESTONE_PREFIX}${name}`, '1');
}

export async function getReminderPrefs(): Promise<ReminderPrefs> {
  const parsed = await readJson<ReminderPrefs>(REMINDER_PREFS_KEY, DEFAULT_REMINDER_PREFS);
  return { ...DEFAULT_REMINDER_PREFS, ...parsed };
}

export async function setReminderPrefs(patch: Partial<ReminderPrefs>): Promise<ReminderPrefs> {
  const next = { ...(await getReminderPrefs()), ...patch };
  await AsyncStorage.setItem(REMINDER_PREFS_KEY, JSON.stringify(next));
  return next;
}

export async function getReminderStats(): Promise<ReminderStats> {
  const parsed = await readJson<ReminderStats>(REMINDER_STATS_KEY, DEFAULT_REMINDER_STATS);
  return { ...DEFAULT_REMINDER_STATS, ...parsed };
}

export async function writeReminderStats(stats: ReminderStats): Promise<void> {
  await AsyncStorage.setItem(REMINDER_STATS_KEY, JSON.stringify(stats));
}

export async function getUnfinishedPractice(): Promise<UnfinishedPractice | null> {
  return readJson<UnfinishedPractice | null>(UNFINISHED_KEY, null);
}

export async function saveUnfinishedPractice(payload: UnfinishedPractice): Promise<void> {
  await AsyncStorage.setItem(UNFINISHED_KEY, JSON.stringify(payload));
}

export async function clearUnfinishedPractice(): Promise<void> {
  await AsyncStorage.removeItem(UNFINISHED_KEY);
}

export async function getDevEngagementOverride(): Promise<EngagementState | null> {
  if (!__DEV__) return null;
  const raw = await AsyncStorage.getItem(DEV_ENGAGEMENT_OVERRIDE_KEY);
  if (!raw) return null;
  return raw as EngagementState;
}

export async function setDevEngagementOverride(state: EngagementState | null): Promise<void> {
  if (!__DEV__) return;
  if (!state) {
    await AsyncStorage.removeItem(DEV_ENGAGEMENT_OVERRIDE_KEY);
    return;
  }
  await AsyncStorage.setItem(DEV_ENGAGEMENT_OVERRIDE_KEY, state);
}

/** Bridges legacy comeback toggle into retention prefs. */
export async function syncLegacyComebackToggle(enabled: boolean): Promise<void> {
  await setReminderPrefs({ inAppNudgesEnabled: enabled });
}

export async function isInAppNudgesEnabled(): Promise<boolean> {
  const prefs = await getReminderPrefs();
  return prefs.inAppNudgesEnabled;
}