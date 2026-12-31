import PostHog from 'posthog-react-native';

import { dropPrivate, limitEvents, redactErrors } from '@/lib/analytics/redact';
import { env } from '@/lib/env';

/** Far more than a busy hour of practice needs. */
const MOST_EVENTS_PER_HOUR = 300;

let client: PostHog | null = null;
let failed = false;

/**
 * One client for the life of the app. It must outlive the root layout: when a screen crashes, the
 * error screen replaces that layout and still has to report the crash.
 */
export function getAnalyticsPosthog(): PostHog | null {
  if (!env.posthogKey || typeof window === 'undefined') return null;
  if (failed) return null;
  try {
    client ??= new PostHog(env.posthogKey, {
      host: env.posthogHost,
      before_send: [redactErrors, dropPrivate, limitEvents(MOST_EVENTS_PER_HOUR)],
      errorTracking: { autocapture: { uncaughtExceptions: true, unhandledRejections: true } },
    });
  } catch {
    // Practice never depends on analytics.
    failed = true;
  }
  return client;
}
