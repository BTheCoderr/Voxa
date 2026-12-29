import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BetaDisclaimer } from '@/components/ui/BetaDisclaimer';
import { GradientBackground } from '@/components/ui/GradientBackground';
import { VoxaButton } from '@/components/ui/VoxaButton';
import { VoxaText } from '@/components/ui/VoxaText';
import { GlassPanel } from '@/components/ui/GlassPanel';
import { palette, spacing } from '@/constants/theme';
import { trackEvent } from '@/lib/analytics/track';
import { setOnboardingComplete } from '@/lib/onboarding/storage';

export default function MicrophoneScreen() {
  const insets = useSafeAreaInsets();
  return (
    <GradientBackground>
      <View style={[styles.container, { paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.xl }]}>
        <View style={styles.header}>
          <VoxaText variant="caption" style={styles.overline}>
            Step 4 of 4
          </VoxaText>
          <VoxaText variant="title">Your voice is the practice space</VoxaText>
          <VoxaText variant="body">
            Voxa uses your microphone for realtime speaking. We will ask for permission when you start your first conversation.
          </VoxaText>
        </View>

        <View style={styles.glyph}>
          <Ionicons name="mic-outline" size={46} color={palette.onAction} />
        </View>

        <GlassPanel>
          <VoxaText variant="lead">A note on privacy</VoxaText>
          <VoxaText variant="body" style={styles.note}>
            Audio is used to power your session and improve feedback. Treat this like a rehearsal studio: calm, focused, and yours.
          </VoxaText>
        </GlassPanel>

        <BetaDisclaimer compact />

        <VoxaButton
          title="Enter Voxa"
          onPress={async () => {
            await setOnboardingComplete(true);
            trackEvent('onboarding_completed');
            router.replace('/(app)/(tabs)');
          }}
        />
      </View>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  glyph: {
    width: 94,
    height: 94,
    borderRadius: 47,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.action,
  },
  container: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    gap: spacing.lg,
    justifyContent: 'space-between',
  },
  header: {
    gap: spacing.sm,
  },
  overline: {
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  note: {
    marginTop: spacing.sm,
  },
});
