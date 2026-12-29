import { useSegments } from 'expo-router';
import { PostHogProvider } from 'posthog-react-native';
import { useEffect } from 'react';

import { getAnalyticsPosthog } from '@/lib/analytics/clientRef';

export function AnalyticsProvider({ children }: { children: React.ReactNode }) {
  const client = getAnalyticsPosthog();

  // Route patterns such as `history/[conversationId]`, so ids are never sent. PostHog's own screen
  // capture reads @react-navigation, which Expo Router no longer shares.
  const screen = useSegments()
    .filter((segment) => !segment.startsWith('('))
    .join('/');
  useEffect(() => {
    void client?.screen(screen || 'index');
  }, [client, screen]);

  if (!client) {
    return <>{children}</>;
  }

  return (
    <PostHogProvider client={client} autocapture={{ captureScreens: false }}>
      {children}
    </PostHogProvider>
  );
}
