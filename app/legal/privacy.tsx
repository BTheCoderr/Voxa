import { ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GradientBackground } from '@/components/ui/GradientBackground';
import { VoxaText } from '@/components/ui/VoxaText';
import { spacing, TRANSPARENT_HEADER_HEIGHT } from '@/constants/theme';

export default function PrivacyScreen() {
  const insets = useSafeAreaInsets();

  return (
    <GradientBackground>
      <ScrollView
        contentContainerStyle={[
          styles.body,
          { paddingTop: insets.top + TRANSPARENT_HEADER_HEIGHT, paddingBottom: insets.bottom + spacing.xl },
        ]}>
        <VoxaText variant="title">Privacy</VoxaText>
        <VoxaText variant="body" style={styles.p}>
          Voxa is built around short speaking-practice sessions. This in-app overview explains the
          main kinds of data the current app can process. The public privacy policy listed with the
          app should contain the full, current terms for a release.
        </VoxaText>

        <VoxaText variant="lead" style={styles.h2}>
          Voice and practice content
        </VoxaText>
        <VoxaText variant="body" style={styles.p}>
          When you start voice practice and grant microphone access, audio is processed to provide
          the realtime conversation. Text practice, transcripts, corrections, coaching recaps, and
          related session data may also be processed to provide feedback and practice history.
          Voxa does not need microphone access when you are not using a voice feature.
        </VoxaText>

        <VoxaText variant="lead" style={styles.h2}>
          Account and progress data
        </VoxaText>
        <VoxaText variant="body" style={styles.p}>
          When you use an account, Voxa can store your email-based account identity, progress,
          completed-session history, conversation messages, corrections, and coaching data through
          Supabase so supported features can sync across sessions and devices.
        </VoxaText>

        <VoxaText variant="lead" style={styles.h2}>
          Service providers
        </VoxaText>
        <VoxaText variant="body" style={styles.p}>
          Depending on the feature and build configuration, Voxa uses services such as Supabase for
          authentication/data, OpenAI for realtime voice, Groq or Gemini for text coaching,
          ElevenLabs for optional voice playback, PostHog for product analytics, and RevenueCat for
          purchase infrastructure. Those providers may process the data needed to deliver their
          part of the service under their own policies and agreements.
        </VoxaText>
        <VoxaText variant="body" style={styles.p}>
          Voxa asks for your permission before it sends practice content to an AI company. Groq or
          Google (Gemini) receive what you type and voice-session transcripts, OpenAI receives your
          voice during live sessions, and ElevenLabs receives the text you ask to hear. You can
          withdraw permission at any time in Profile → Share practice with AI.
        </VoxaText>

        <VoxaText variant="lead" style={styles.h2}>
          Analytics and purchases
        </VoxaText>
        <VoxaText variant="body" style={styles.p}>
          Product analytics are only sent when analytics are configured in the build. If
          you buy Voxa Plus, the store handles your payment. RevenueCat receives your Voxa account ID,
          purchase history and visits to the Voxa Plus screen so your plan works and Voxa can compare
          versions of that screen. Voxa never sees your card details. Voxa does not use an advertising
          SDK in the current product architecture.
        </VoxaText>

        <VoxaText variant="lead" style={styles.h2}>
          Deleting your account
        </VoxaText>
        <VoxaText variant="body" style={styles.p}>
          You can permanently delete your account at any time from Profile → Delete account. This
          removes your account, synced practice history, corrections, progress, and usage records
          from Voxa’s servers, and clears practice data stored on this device. Deletion cannot be
          undone.
        </VoxaText>

        <VoxaText variant="lead" style={styles.h2}>
          Questions or data requests
        </VoxaText>
        <VoxaText variant="body" style={styles.p}>
          Use the support contact listed on Voxa’s App Store page or official website for privacy
          questions or other data requests.
        </VoxaText>
      </ScrollView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  body: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  p: {
    lineHeight: 22,
  },
  h2: {
    marginTop: spacing.sm,
  },
});
