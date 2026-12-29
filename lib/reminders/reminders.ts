import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { trackEvent } from '@/lib/analytics/track';
import { loadLocalProgress } from '@/lib/progress/storage';
import { localDayKey } from '@/lib/progress/streak';
import { planReminders } from '@/lib/reminders/plan';

const ENABLED_KEY = '@voxa/reminders/v1/enabled';
const CHANNEL = 'practice-reminders';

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

/** Replaces the planned reminders. Called on every visit, so they only arrive after a quiet spell. */
export async function refreshReminders(): Promise<void> {
  if (!remindersSupported) return;
  try {
    // Practice reminders are the only notifications Voxa schedules.
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!(await getRemindersEnabled())) return;
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL, {
        name: 'Practice reminders',
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    }
    const { lastDay } = await loadLocalProgress();
    for (const { date, title, body } of planReminders(lastDay === localDayKey())) {
      await Notifications.scheduleNotificationAsync({
        content: { title, body },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date,
          channelId: CHANNEL,
        },
      });
    }
  } catch (e) {
    console.warn('refreshReminders', e);
  }
}

/** Keeps reminders current while the app runs, and records when one brings someone back. */
export function startReminders(): () => void {
  if (!remindersSupported) return () => undefined;
  void refreshReminders();
  const opened = Notifications.addNotificationResponseReceivedListener(() => {
    trackEvent('reminder_opened');
  });
  return () => opened.remove();
}
