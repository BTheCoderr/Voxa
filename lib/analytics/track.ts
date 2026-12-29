import type { JsonType } from '@posthog/core';

import { getAnalyticsPosthog } from '@/lib/analytics/clientRef';

/** Fires when PostHog is configured; no-op otherwise. */
export function trackEvent(name: string, properties?: Record<string, JsonType>): void {
  try {
    const client = getAnalyticsPosthog();
    if (!client) return;
    client.capture(name, properties);
  } catch {
    /* ignore analytics failures */
  }
}

/** Reports a crash the app caught itself, and sends it right away in case the person closes the app. */
export function reportCrash(error: Error): void {
  try {
    const client = getAnalyticsPosthog();
    if (!client) return;
    client.captureException(error, { source: 'error_boundary' });
    client.capture('app_error_boundary', { message: error.message, name: error.name });
    void client.flush().catch(() => undefined);
  } catch {
    /* ignore analytics failures */
  }
}
