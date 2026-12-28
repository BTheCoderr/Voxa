import { AppState, Platform, type AppStateStatus } from 'react-native';

import {
  bootstrapRetentionAnalytics,
  onAppForegroundRetentionCheck,
} from '@/lib/retention/analytics';
import type { EngagementState } from '@/lib/retention/engagement';
import {
  configureNotificationHandler,
  recordReminderIgnoredDay,
  recordReminderOpened,
  syncPracticeReminders,
} from '@/lib/retention/reminders';

let appLaunchMs = Date.now();
let listenersAttached = false;

export function markAppLaunchForRetention(): void {
  appLaunchMs = Date.now();
}

export function attachRetentionLifecycle(engagementProvider: () => Promise<EngagementState>): void {
  if (listenersAttached) return;
  listenersAttached = true;

  configureNotificationHandler();
  if (Platform.OS !== 'web') {
    void import('expo-notifications')
      .then((Notifications) => {
        Notifications.addNotificationResponseReceivedListener(() => {
          void recordReminderOpened();
        });
      })
      .catch(() => undefined);
  }

  void bootstrapRetentionAnalytics();

  const onState = (status: AppStateStatus) => {
    if (status !== 'active') return;
    void onAppForegroundRetentionCheck();
    void engagementProvider().then((engagement) => syncPracticeReminders(engagement));
    void recordReminderIgnoredDay();
  };

  AppState.addEventListener('change', onState);
}

export function getAppLaunchElapsedMs(): number {
  return Date.now() - appLaunchMs;
}