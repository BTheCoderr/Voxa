import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import type { ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useMemo } from 'react';
import 'react-native-reanimated';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { AppState, StyleSheet, useColorScheme } from 'react-native';

import { AnalyticsProvider } from '@/lib/analytics/posthog';
import { reportCrash } from '@/lib/analytics/track';
import { AuthProvider, useAuth } from '@/lib/auth/AuthContext';
import { configureRevenueCat } from '@/lib/purchases/revenuecat';
import { refreshReminders, startReminders } from '@/lib/reminders/reminders';
import { noteOpening, noteReady, reportStartupProblem, trackRetention } from '@/lib/startup/diagnostics';
import { runStartupTasks } from '@/lib/startup/tasks';

import { BetaDisclaimer } from '@/components/ui/BetaDisclaimer';
import { GradientBackground } from '@/components/ui/GradientBackground';
import { VoxaButton } from '@/components/ui/VoxaButton';
import { VoxaText } from '@/components/ui/VoxaText';
import { palette, spacing } from '@/constants/theme';
import { t } from '@/lib/i18n/core';
import { noteFirstScreen, startPerf } from '@/lib/perf/perf';

export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => {
    reportCrash(error);
  }, [error]);

  return (
    <GradientBackground>
      <SafeAreaView style={styles.errSafe}>
        <VoxaText variant="caption" style={styles.errBeta}>{t('Voxa')}</VoxaText>
        <VoxaText variant="title">{t('Something went wrong')}</VoxaText>
        <VoxaText variant="body" style={styles.errMsg}>
          {__DEV__ ? error.message : t('Voxa hit an unexpected problem. Your saved progress is safe — try again.')}
        </VoxaText>
        <BetaDisclaimer compact />
        <VoxaButton title={t('Try again')} onPress={() => void retry()} containerStyle={styles.errBtn} />
      </SafeAreaView>
    </GradientBackground>
  );
}

export const unstable_settings = {
  anchor: 'index',
};

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

/** `dark` must match the system, or native headers resolve the adaptive colors as light. */
function navigationTheme(dark: boolean) {
  const base = dark ? DarkTheme : DefaultTheme;
  return {
    ...base,
    colors: {
      ...base.colors,
      primary: palette.accent,
      background: palette.canvas,
      card: palette.canvas,
      text: palette.textPrimary,
      border: palette.line,
      notification: palette.accent,
    },
  };
}

export default function RootLayout() {
  useEffect(() => {
    let stopReminders = () => undefined as void;
    // None of these is needed to open the app.
    runStartupTasks(
      [
        { name: 'diagnostics', run: noteOpening },
        { name: 'performance', run: startPerf },
        { name: 'purchases', run: configureRevenueCat },
        { name: 'reminders', run: () => void (stopReminders = startReminders()) },
        { name: 'retention', run: trackRetention },
      ],
      reportStartupProblem,
    );
    const visits = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refreshReminders();
    });
    return () => {
      visits.remove();
      stopReminders();
    };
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
  const scheme = useColorScheme();
  const { initialized, reconnecting, user } = useAuth();

  const stack = useMemo(
    () => (
      <ThemeProvider value={navigationTheme(scheme === 'dark')}>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: palette.canvas } }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="auth" options={{ headerShown: false }} />
          <Stack.Screen name="(onboarding)" />
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(app)" />
          <Stack.Screen name="legal" />
          <Stack.Screen name="event/[slug]" />
        </Stack>
      </ThemeProvider>
    ),
    [scheme],
  );

  useEffect(() => {
    if (!initialized) return;
    void SplashScreen.hideAsync().catch(() => undefined);
    noteFirstScreen();
    noteReady(user ? 'signed_in' : reconnecting ? 'reconnecting' : 'signed_out');
  }, [initialized, reconnecting, user]);

  if (!initialized) {
    return null;
  }

  return stack;
}

const styles = StyleSheet.create({
  errSafe: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    justifyContent: 'center',
    gap: spacing.md,
  },
  errBeta: {
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  errMsg: {
  },
  errBtn: {
    marginTop: spacing.lg,
  },
});
