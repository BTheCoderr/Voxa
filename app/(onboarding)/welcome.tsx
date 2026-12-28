import { router } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BetaDisclaimer } from '@/components/ui/BetaDisclaimer';
import { BrandHeader } from '@/components/ui/BrandHeader';
import { GradientBackground } from '@/components/ui/GradientBackground';
import { VoiceWave } from '@/components/ui/VoiceWave';
import { VoxaButton } from '@/components/ui/VoxaButton';
import { VoxaText } from '@/components/ui/VoxaText';
import { spacing } from '@/constants/theme';

import { trackEvent } from '@/lib/analytics/track';

export default function WelcomeScreen() {
  const insets = useSafeAreaInsets();
  useEffect(() => {
    trackEvent('onboarding_started');
  }, []);
  return (
    <GradientBackground tone="plum">
      <View style={[styles.container, { paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.xl }]}>
        <View style={styles.copy}>
          <BrandHeader />
          <VoiceWave style={styles.wave} />
          <VoxaText variant="hero">Practice before it matters.</VoxaText>
          <VoxaText variant="lead">
            Rehearse interviews, meetings and everyday conversations with an AI coach.
          </VoxaText>
        </View>

        <VoxaButton title="Begin" onPress={() => router.push('/(onboarding)/language')} containerStyle={styles.cta} />
        <BetaDisclaimer compact />
        <VoxaText variant="muted" style={styles.disclaimer}>
          Short daily sessions. Supportive corrections. No judgment — just steady progress.
        </VoxaText>
      </View>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: spacing.xl,
    justifyContent: 'space-between',
  },
  copy: {
    gap: spacing.md,
  },
  wave: {
    marginVertical: spacing.lg,
  },
  cta: {
    marginTop: spacing.lg,
  },
  disclaimer: {
    textAlign: 'center',
    marginTop: spacing.md,
  },
});
