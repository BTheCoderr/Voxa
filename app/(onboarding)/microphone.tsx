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
import { isVoicePracticeMode } from '@/lib/ai/mode';
import { trackEvent } from '@/lib/analytics/track';
import { setOnboardingComplete } from '@/lib/onboarding/storage';
import { t } from '@/lib/i18n/core';
import { perf } from '@/lib/perf/perf';

/** This step describes how practice works in this build, so it never promises a feature that is off. */
const COPY = isVoicePracticeMode()
  ? {
      icon: 'mic-outline',
      title: t('Your voice is the practice space'),
      body: t('Voxa uses your microphone for realtime speaking. We will ask for permission when you start your first conversation.'),
      note: t('Audio is used to power your session and improve feedback. Treat this like a rehearsal studio: calm, focused, and yours.'),
    } as const
  : {
      icon: 'chatbubbles-outline',
      title: t('How practice works'),
      body: t('Type or dictate your side of the conversation. Your coach replies, shows you a better way to say it, and can read it aloud.'),
      note: t('Voxa asks before it shares your practice with an AI company, and it never keeps a recording of your voice.'),
    } as const;

export default function MicrophoneScreen() {
  const insets = useSafeAreaInsets();
  return (
    <GradientBackground>
      <View style={[styles.container, { paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.xl }]}>
        <View style={styles.header}>
          <VoxaText variant="caption" style={styles.overline}>{t('Step 4 of 4')}</VoxaText>
          <VoxaText variant="title">{COPY.title}</VoxaText>
          <VoxaText variant="body">
            {COPY.body}
          </VoxaText>
        </View>

        <View style={styles.glyph}>
          <Ionicons name={COPY.icon} size={46} color={palette.onAction} />
        </View>

        <GlassPanel>
          <VoxaText variant="lead">{t('A note on privacy')}</VoxaText>
          <VoxaText variant="body" style={styles.note}>
            {COPY.note}
          </VoxaText>
        </GlassPanel>

        <BetaDisclaimer compact />

        <VoxaButton
          title={t('Enter Voxa')}
          onPress={async () => {
            await setOnboardingComplete(true);
            trackEvent('onboarding_completed', perf.summary());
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
