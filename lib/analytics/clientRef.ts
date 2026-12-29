import PostHog from 'posthog-react-native';

import { env } from '@/lib/env';

let client: PostHog | null = null;

/**
 * One client for the life of the app. It must outlive the root layout: when a screen crashes, the
 * error screen replaces that layout and still has to report the crash.
 */
export function getAnalyticsPosthog(): PostHog | null {
  if (!env.posthogKey || typeof window === 'undefined') return null;
  client ??= new PostHog(env.posthogKey, {
    host: env.posthogHost,
    errorTracking: { autocapture: { uncaughtExceptions: true, unhandledRejections: true } },
  });
  return client;
}
