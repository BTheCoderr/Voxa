import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { trackEvent } from '@/lib/analytics/track';
import { loadLocalProgress } from '@/lib/progress/storage';
import { localDayKey } from '@/lib/progress/streak';
import { planEventReminder, planReminders, planTrialReminder, type PlannedReminder } from '@/lib/reminders/plan';
import { t } from '../i18n/core.ts';

const ENABLED_KEY = '@voxa/reminders/v1/enabled';
const EVENT_DAY_KEY = '@voxa/reminders/v1/event_day';
const TRIAL_END_KEY = '@voxa/reminders/v1/trial_end';
const CHANNEL = 'practice-reminders';
const PLAN_CHANNEL = 'plan-reminders';

export const remindersSupported = Platform.OS !== 'web';

export async function getRemindersEnabled(): Promise<boolean> {
  return (await AsyncStorage.getItem(ENABLED_KEY)) === 'true';
}

/** Asks the phone for permission the first time. Returns whether reminders are on afterwards. */
export async function setRemindersEnabled(enabled: boolean): Promise<boolean> {
  if (!remindersSupported) return false;
  const granted = enabled && (await Notifications.requestPermissionsAsync()).granted;
  await AsyncStorage.setItem(ENABLED_KEY, granted ? 'true' : 'false');
  trackEvent('reminders_changed', { requested: enabled, enabled: granted });
  await refreshReminders();
  return granted;
}

export async function hasTrialReminder(endsAt: string): Promise<boolean> {
  return (await AsyncStorage.getItem(TRIAL_END_KEY)) === endsAt;
}

/** Only when the person asks for it. Separate from practice reminders, which can stay off. */
export async function setTrialReminder(endsAt: string): Promise<boolean> {
  if (!remindersSupported) return false;
  const { granted } = await Notifications.requestPermissionsAsync();
  if (granted) {
    await AsyncStorage.setItem(TRIAL_END_KEY, endsAt);
    await refreshReminders();
  }
  trackEvent('trial_reminder_set', { enabled: granted });
  return granted;
}

/** For when the trial was cancelled, has turned into a paid plan, or belongs to someone who signed out. */
export async function clearTrialReminder(): Promise<void> {
  if (!remindersSupported || !(await AsyncStorage.getItem(TRIAL_END_KEY))) return;
  await AsyncStorage.removeItem(TRIAL_END_KEY);
  await refreshReminders();
}

/** The day of what someone is preparing for. Null clears it, also when they sign out. */
export async function setEventDay(day: string | null): Promise<void> {
  if (!remindersSupported) return;
  try {
    if ((await AsyncStorage.getItem(EVENT_DAY_KEY)) === day) return;
    if (day) await AsyncStorage.setItem(EVENT_DAY_KEY, day);
    else await AsyncStorage.removeItem(EVENT_DAY_KEY);
    await refreshReminders();
  } catch (e) {
    console.warn('setEventDay', e);
  }
}

/** The fixed id means that two refreshes at once can't leave the same reminder twice. */
async function schedule(id: string, channelId: string, { date, title, body }: PlannedReminder): Promise<void> {
  await Notifications.scheduleNotificationAsync({
    identifier: id,
    content: { title, body, data: { kind: channelId } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId },
  });
}

/** Replaces the planned reminders. Called on every visit, so they only arrive after a quiet spell. */
export async function refreshReminders(): Promise<void> {
  if (!remindersSupported) return;
  try {
    // Practice, event and trial reminders are the only notifications Voxa schedules.
    await Notifications.cancelAllScheduledNotificationsAsync();
    const trialEnd = await AsyncStorage.getItem(TRIAL_END_KEY);
    const trialReminder = trialEnd ? planTrialReminder(trialEnd) : null;
    if (trialReminder) {
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync(PLAN_CHANNEL, {
          name: t('Free trial reminder'),
          importance: Notifications.AndroidImportance.DEFAULT,
        });
      }
      await schedule('trial-end', PLAN_CHANNEL, trialReminder);
    }
    if (!(await getRemindersEnabled())) return;
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL, {
        name: t('Practice reminders'),
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    }
    const { lastDay } = await loadLocalProgress();
    const eventDay = await AsyncStorage.getItem(EVENT_DAY_KEY);
    const eventReminder = eventDay ? planEventReminder(eventDay) : null;
    if (eventReminder) await schedule('event', CHANNEL, eventReminder);
    for (const [index, reminder] of planReminders(lastDay === localDayKey()).entries()) {
      // One notification an evening is enough.
      if (eventReminder && localDayKey(reminder.date) === localDayKey(eventReminder.date)) continue;
      await schedule(`practice-${index}`, CHANNEL, reminder);
    }
  } catch (e) {
    console.warn('refreshReminders', e);
  }
}

/** Keeps reminders current while the app runs, and records when one brings someone back. */
export function startReminders(): () => void {
  if (!remindersSupported) return () => undefined;
  void refreshReminders();
  const opened = Notifications.addNotificationResponseReceivedListener(({ notification }) => {
    trackEvent('reminder_opened', { trial: notification.request.content.data?.kind === PLAN_CHANNEL });
  });
  return () => opened.remove();
}
