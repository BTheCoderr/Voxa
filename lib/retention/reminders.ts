import { Platform } from 'react-native';

import type { EngagementState } from '@/lib/retention/engagement';
import {
  dedupeReminderIdentifiers,
  isWithinQuietHours,
  pickReminderMessage,
  reminderNotificationId,
  resolveReminderFireHour,
  shouldScheduleReminderToday,
} from '@/lib/retention/reminderMessages';
import {
  getReminderPrefs,
  getReminderStats,
  writeReminderStats,
  type ReminderStats,
} from '@/lib/retention/storage';
import { localDayKey } from '@/lib/retention/time';
import { trackRetentionEvent } from '@/lib/retention/analytics';
import { isNotificationPermissionGranted } from '@/lib/retention/notificationPermissions';

export async function requestNotificationPermissionIfNeeded(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const Notifications = await import('expo-notifications');
    const current = await Notifications.getPermissionsAsync();
    if (isNotificationPermissionGranted(current)) return true;
    const asked = await Notifications.requestPermissionsAsync();
    return isNotificationPermissionGranted(asked);
  } catch {
    return false;
  }
}

export async function syncPracticeReminders(engagement: EngagementState, now = new Date()): Promise<void> {
  if (Platform.OS === 'web') return;

  const prefs = await getReminderPrefs();
  if (!prefs.pushOptIn) {
    await cancelAllPracticeReminders();
    return;
  }

  const permitted = await requestNotificationPermissionIfNeeded();
  if (!permitted) return;

  const stats = await getReminderStats();
  const todayKey = localDayKey(now);
  if (
    !shouldScheduleReminderToday({
      todayKey,
      lastSentDayKey: stats.lastSentDayKey,
      consecutiveIgnores: stats.consecutiveIgnores,
    })
  ) {
    return;
  }

  const fireHour = resolveReminderFireHour(prefs.hour, prefs.quietStartHour, prefs.quietEndHour);
  if (isWithinQuietHours(fireHour, prefs.quietStartHour, prefs.quietEndHour)) {
    return;
  }

  const message = pickReminderMessage(engagement, stats.rotationIndex);
  const triggerDate = new Date(now);
  triggerDate.setHours(fireHour, prefs.minute, 0, 0);
  if (triggerDate.getTime() <= now.getTime()) {
    triggerDate.setDate(triggerDate.getDate() + 1);
  }

  const id = reminderNotificationId(localDayKey(triggerDate));

  try {
    const Notifications = await import('expo-notifications');
    await Notifications.cancelScheduledNotificationAsync(id).catch(() => undefined);

    await Notifications.scheduleNotificationAsync({
      identifier: id,
      content: {
        title: message.title,
        body: message.body,
        data: { kind: 'practice_reminder', engagement },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: triggerDate,
      },
    });

    const nextStats: ReminderStats = {
      ...stats,
      lastSentDayKey: localDayKey(triggerDate),
      rotationIndex: stats.rotationIndex + 1,
      remindersSentCount: stats.remindersSentCount + 1,
    };
    await writeReminderStats(nextStats);
    trackRetentionEvent('reminder_scheduled', {
      engagement,
      fire_hour: fireHour,
      day_key: nextStats.lastSentDayKey,
    });
  } catch {
    /* native module unavailable until rebuild */
  }
}

export async function cancelAllPracticeReminders(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const Notifications = await import('expo-notifications');
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    const ids = dedupeReminderIdentifiers(
      scheduled
        .map((item) => item.identifier)
        .filter((identifier) => identifier.startsWith('voxa-practice-reminder-')),
    );
    await Promise.all(ids.map((identifier) => Notifications.cancelScheduledNotificationAsync(identifier)));
  } catch {
    /* noop */
  }
}

export async function recordReminderOpened(now = new Date()): Promise<void> {
  const stats = await getReminderStats();
  const todayKey = localDayKey(now);
  await writeReminderStats({
    ...stats,
    lastOpenedDayKey: todayKey,
    consecutiveIgnores: 0,
  });
  trackRetentionEvent('reminder_opened', { day_key: todayKey });
}

export async function recordReminderIgnoredDay(now = new Date()): Promise<void> {
  const stats = await getReminderStats();
  if (!stats.lastSentDayKey) return;
  const todayKey = localDayKey(now);
  if (stats.lastSentDayKey >= todayKey) return;
  if (stats.lastOpenedDayKey === stats.lastSentDayKey) return;
  await writeReminderStats({
    ...stats,
    consecutiveIgnores: stats.consecutiveIgnores + 1,
  });
}

export async function recordPracticeAfterReminder(now = new Date()): Promise<void> {
  const stats = await getReminderStats();
  const todayKey = localDayKey(now);
  if (stats.lastOpenedDayKey !== todayKey && stats.lastSentDayKey !== todayKey) return;
  await writeReminderStats({
    ...stats,
    practiceAfterReminderCount: stats.practiceAfterReminderCount + 1,
    consecutiveIgnores: 0,
  });
  trackRetentionEvent('reminder_practice_completed', { day_key: todayKey });
}

export function configureNotificationHandler(): void {
  if (Platform.OS === 'web') return;
  void import('expo-notifications')
    .then((Notifications) => {
      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowAlert: true,
          shouldPlaySound: false,
          shouldSetBadge: false,
          shouldShowBanner: true,
          shouldShowList: true,
        }),
      });
    })
    .catch(() => undefined);
}