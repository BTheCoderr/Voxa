import type { EngagementState } from '@/lib/retention/engagement';

export type ReminderMessage = {
  title: string;
  body: string;
};

const ROTATION: ReminderMessage[] = [
  {
    title: 'One short conversation',
    body: 'A five-minute Voxa rep keeps your rhythm moving.',
  },
  {
    title: 'Your practice window',
    body: 'Pick one scenario and speak or type — no marathon required.',
  },
  {
    title: 'Ready for a quick rep?',
    body: 'Voxa saved your level. Jump back in with one focused session.',
  },
  {
    title: 'Keep the habit light',
    body: 'Finish one conversation today and call it a win.',
  },
];

export function pickReminderMessage(
  engagement: EngagementState,
  rotationIndex: number,
): ReminderMessage {
  const base = ROTATION[rotationIndex % ROTATION.length] ?? ROTATION[0]!;
  if (engagement === 'returning' || engagement === 'dormant') {
    return {
      title: 'Easy comeback',
      body: 'No catch-up session — one conversation is enough today.',
    };
  }
  if (engagement === 'at_risk') {
    return {
      title: 'Protect your streak',
      body: 'A single short practice today keeps momentum alive.',
    };
  }
  return base;
}

export function reminderNotificationId(dayKey: string): string {
  return `voxa-practice-reminder-${dayKey}`;
}

/** At most one reminder per allowed day; skip if already sent today. */
export function shouldScheduleReminderToday(args: {
  todayKey: string;
  lastSentDayKey: string | null;
  consecutiveIgnores: number;
}): boolean {
  if (args.lastSentDayKey === args.todayKey) return false;
  if (args.consecutiveIgnores >= 6) return false;
  if (args.consecutiveIgnores >= 3) {
    if (!args.lastSentDayKey) return true;
    const last = new Date(`${args.lastSentDayKey}T12:00:00`);
    const today = new Date(`${args.todayKey}T12:00:00`);
    const gap = Math.floor((today.getTime() - last.getTime()) / 86_400_000);
    return gap >= 2;
  }
  return true;
}

export function isWithinQuietHours(
  hour: number,
  quietStart: number,
  quietEnd: number,
): boolean {
  if (quietStart === quietEnd) return false;
  if (quietStart < quietEnd) {
    return hour >= quietStart && hour < quietEnd;
  }
  return hour >= quietStart || hour < quietEnd;
}

export function resolveReminderFireHour(
  preferredHour: number,
  quietStart: number,
  quietEnd: number,
): number {
  if (!isWithinQuietHours(preferredHour, quietStart, quietEnd)) {
    return preferredHour;
  }
  let candidate = quietEnd;
  if (candidate === preferredHour) candidate = (quietEnd + 1) % 24;
  return candidate;
}

export function dedupeReminderIdentifiers(ids: string[]): string[] {
  return [...new Set(ids.filter(Boolean))];
}