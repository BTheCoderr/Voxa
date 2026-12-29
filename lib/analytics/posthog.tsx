import { useSegments } from 'expo-router';
import PostHog, { PostHogProvider } from 'posthog-react-native';
import { useEffect, useLayoutEffect, useMemo } from 'react';

import { setAnalyticsPosthog } from '@/lib/analytics/clientRef';
import { env } from '@/lib/env';

export function AnalyticsProvider({ children }: { children: React.ReactNode }) {
  const client = useMemo(() => {
    if (!env.posthogKey || typeof window === 'undefined') return null;
    return new PostHog(env.posthogKey, {
      host: env.posthogHost,
    });
  }, []);

  useLayoutEffect(() => {
    setAnalyticsPosthog(client);
    return () => {
      setAnalyticsPosthog(null);
    };
  }, [client]);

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
