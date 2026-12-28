import { ThemeProvider, DefaultTheme } from '@react-navigation/native';
import type { ErrorBoundaryProps } from 'expo-router';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useMemo } from 'react';
import 'react-native-reanimated';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StyleSheet } from 'react-native';

import { AnalyticsProvider } from '@/lib/analytics/posthog';
import { trackEvent } from '@/lib/analytics/track';
import { AuthProvider, useAuth } from '@/lib/auth/AuthContext';
import { configureRevenueCat } from '@/lib/purchases/revenuecat';
import { attachRetentionLifecycle, markAppLaunchForRetention } from '@/lib/retention/bootstrap';
import { classifyEngagement } from '@/lib/retention/engagement';
import { getFirstOpenDay } from '@/lib/retention/storage';

import { BetaDisclaimer } from '@/components/ui/BetaDisclaimer';
import { GradientBackground } from '@/components/ui/GradientBackground';
import { VoxaButton } from '@/components/ui/VoxaButton';
import { VoxaText } from '@/components/ui/VoxaText';
import { palette, spacing, voxaNavTheme } from '@/constants/theme';
import { stackAnimation } from '@/lib/navigation/stackAnimation';

export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => {
    trackEvent('app_error_boundary', { message: error.message, name: error.name });
  }, [error]);

  return (
    <GradientBackground>
      <SafeAreaView style={styles.errSafe}>
        <VoxaText variant="caption" style={styles.errBeta}>
          Voxa
        </VoxaText>
        <VoxaText variant="title">Something went wrong</VoxaText>
        <VoxaText variant="body" style={styles.errMsg}>
          {__DEV__ ? error.message : 'Voxa hit an unexpected problem. Your saved progress is safe — try again.'}
        </VoxaText>
        <BetaDisclaimer compact />
        <VoxaButton title="Try again" onPress={() => void retry()} containerStyle={styles.errBtn} />
      </SafeAreaView>
    </GradientBackground>
  );
}

export const unstable_settings = {
  initialRouteName: 'index',
};

SplashScreen.preventAutoHideAsync();

const VoxaNavigationTheme = {
  ...DefaultTheme,
  dark: voxaNavTheme.dark,
  colors: {
    ...DefaultTheme.colors,
    ...voxaNavTheme.colors,
  },
  fonts: DefaultTheme.fonts,
};

export default function RootLayout() {
  useEffect(() => {
    markAppLaunchForRetention();
    configureRevenueCat();
    attachRetentionLifecycle(async () =>
      classifyEngagement({
        completedSessionCount: 0,
        streak: 0,
        firstAppOpenDay: await getFirstOpenDay(),
      }),
    );
  }, []);

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <AnalyticsProvider>
          <RootStack />
        </AnalyticsProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

function RootStack() {
  const { initialized } = useAuth();

  const stack = useMemo(
    () => (
      <ThemeProvider value={VoxaNavigationTheme}>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: palette.void },
            animation: stackAnimation('fade'),
          }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="auth" options={{ headerShown: false }} />
          <Stack.Screen name="(onboarding)" />
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(app)" />
          <Stack.Screen name="legal" />
        </Stack>
      </ThemeProvider>
    ),
    [],
  );

  useEffect(() => {
    if (!initialized) return;
    void SplashScreen.hideAsync();
  }, [initialized]);

  if (!initialized) {
    return null;
  }

  return stack;
}

const styles = StyleSheet.create({
  errSafe: {
    flex: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    justifyContent: 'center',
    gap: spacing.md,
  },
  errBeta: {
    opacity: 0.8,
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  errMsg: {
    opacity: 0.95,
  },
  errBtn: {
    marginTop: spacing.lg,
  },
});
