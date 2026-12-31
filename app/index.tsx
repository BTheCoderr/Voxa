import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { BetaDisclaimer } from '@/components/ui/BetaDisclaimer';
import { GradientBackground } from '@/components/ui/GradientBackground';
import { VoxaText } from '@/components/ui/VoxaText';
import { palette, spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth/AuthContext';
import { getOnboardingComplete } from '@/lib/onboarding/storage';
import { reportStartupProblem } from '@/lib/startup/diagnostics';
import { withFallback } from '@/lib/startup/tasks';
import { t } from '@/lib/i18n/core';

const ONBOARDING_TIMEOUT_MS = 3_000;

export default function Index() {
  const { initialized, user } = useAuth();
  const [onboardingComplete, setOnboardingComplete] = useState<boolean | null>(null);

  useEffect(() => {
    if (!initialized) return;
    // Someone who is signed in has been here before, so a slow phone doesn't send them through it again.
    void withFallback(getOnboardingComplete(), Boolean(user), ONBOARDING_TIMEOUT_MS, () =>
      reportStartupProblem('onboarding'),
    ).then(setOnboardingComplete);
  }, [initialized, user]);

  if (!initialized || onboardingComplete === null) {
    return (
      <GradientBackground>
        <View style={styles.boot}>
          <ActivityIndicator size="large" color={palette.accent} />
          <VoxaText variant="body" style={styles.bootText}>
            {t('Starting Voxa…')}
          </VoxaText>
          <BetaDisclaimer compact />
        </View>
      </GradientBackground>
    );
  }

  if (!onboardingComplete) {
    return <Redirect href="/(onboarding)/welcome" />;
  }

  return <Redirect href="/(app)/(tabs)" />;
}

const styles = StyleSheet.create({
  boot: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
    gap: spacing.md,
  },
  bootText: {
    textAlign: 'center',
  },
});
