import { t } from '../i18n/core.ts';

export type PlannedReminder = { date: Date; title: string; body: string };

const HOUR = 18;
const MINUTE = 30;

/** Days after the last visit. Then Voxa goes quiet instead of nagging someone who left. */
export const REMINDER_SCHEDULE = [
  {
    day: 0,
    title: 'One short conversation',
    body: 'A few minutes of practice keeps your rhythm moving.',
  },
  {
    day: 2,
    title: 'Ready for a quick practice?',
    body: 'Pick one conversation and rehearse it before it matters.',
  },
  {
    day: 6,
    title: 'Easy comeback',
    body: 'No catching up needed. One conversation is enough.',
  },
];

const TRIAL_NOTICE_MS = 48 * 60 * 60 * 1000;

/** Two days before the first charge, which leaves time to cancel. Null once that moment has passed. */
export function planTrialReminder(endsAt: string, now = new Date()): PlannedReminder | null {
  const date = new Date(new Date(endsAt).getTime() - TRIAL_NOTICE_MS);
  if (!(date > now)) return null;
  return {
    date,
    title: t('Your free trial ends in 2 days'),
    body: t('Keep Voxa Plus, or cancel in your store account by tomorrow so you aren’t charged.'),
  };
}

/** The evening before something they are preparing for. The text names no details: others can see a lock screen. */
export function planEventReminder(day: string, now = new Date()): PlannedReminder | null {
  const [year, month, date] = day.split('-').map(Number);
  if (!year || !month || !date) return null;
  const evening = new Date(year, month - 1, date - 1, HOUR, MINUTE);
  if (evening <= now) return null;
  return {
    date: evening,
    title: t('Tomorrow is the day'),
    body: t('If it helps, run through it once tonight.'),
  };
}

/** Early evening where the person is, starting tomorrow when today is already done or too late. */
export function planReminders(practicedToday: boolean, now = new Date()): PlannedReminder[] {
  const first = new Date(now);
  first.setHours(HOUR, MINUTE, 0, 0);
  if (practicedToday || first <= now) first.setDate(first.getDate() + 1);

  return REMINDER_SCHEDULE.map(({ day, title, body }) => {
    const date = new Date(first);
    date.setDate(date.getDate() + day);
    return { date, title: t(title), body: t(body) };
  });
}
