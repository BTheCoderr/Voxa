import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Purchases from 'react-native-purchases';

import { Waveform } from '@/components/practice/Waveform';
import { GradientBackground } from '@/components/ui/GradientBackground';
import { VoxaButton } from '@/components/ui/VoxaButton';
import { VoxaText } from '@/components/ui/VoxaText';
import { colors, spacing } from '@/constants/theme';
import { trackEvent } from '@/lib/analytics/track';
import { env } from '@/lib/env';

export default function PlusScreen() {
  const insets = useSafeAreaInsets();
  const [status, setStatus] = useState<string | null>(null);
  const billingConfigured = Boolean(env.revenueCatIos || env.revenueCatAndroid);

  useEffect(() => {
    trackEvent('plus_viewed');
  }, []);

  const openPlans = async () => {
    trackEvent('plans_opened');
    if (!billingConfigured) {
      setStatus('Plans are not available in this build yet. You can keep practicing free.');
      return;
    }
    try {
      const offerings = await Purchases.getOfferings();
      if (!offerings.current?.availablePackages.length) {
        setStatus('No plans are available right now. You can keep practicing free.');
        return;
      }
      setStatus('Choose a plan from the store sheet when it appears. Free practice stays available.');
    } catch {
      setStatus('Plans could not be loaded. You can keep practicing free.');
    }
  };

  const restore = async () => {
    if (!billingConfigured) {
      setStatus('Restore is unavailable until billing is configured.');
      return;
    }
    try {
      await Purchases.restorePurchases();
      setStatus('Purchases restored if an active plan was found.');
    } catch {
      setStatus('Could not restore purchases. Try again later.');
    }
  };

  return (
    <GradientBackground appearance="immersive">
      <View
        style={[
          styles.wrap,
          { paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.xl },
        ]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => router.back()}>
          <VoxaText variant="title" tone="onDark">
            ×
          </VoxaText>
        </Pressable>
        <Waveform height={120} />
        <VoxaText variant="hero" tone="onDark">
          Voxa Plus
        </VoxaText>
        <VoxaText variant="title" tone="onDark">
          More time to speak.
        </VoxaText>
        <VoxaText variant="body" style={styles.copy}>
          Plus benefits and pricing will appear here only after store products are verified. Free practice stays available.
        </VoxaText>
        {status ? (
          <VoxaText variant="body" style={styles.copy}>
            {status}
          </VoxaText>
        ) : null}
        <View style={styles.actions}>
          <VoxaButton title="View plans" onPress={() => void openPlans()} />
          <VoxaButton
            title="Keep practicing free"
            variant="ghost"
            textStyle={styles.lightLink}
            onPress={() => router.replace('/(app)/(tabs)')}
          />
          <VoxaButton
            title="Restore purchases"
            variant="ghost"
            textStyle={styles.lightLink}
            onPress={() => void restore()}
          />
        </View>
      </View>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    paddingHorizontal: spacing.xl,
    gap: spacing.md,
  },
  copy: {
    color: colors.lavender,
  },
  actions: {
    marginTop: 'auto',
    gap: spacing.sm,
  },
  lightLink: {
    color: colors.ivory,
  },
});
