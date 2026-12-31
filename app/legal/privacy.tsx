import { Linking, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GradientBackground } from '@/components/ui/GradientBackground';
import { VoxaButton } from '@/components/ui/VoxaButton';
import { VoxaText } from '@/components/ui/VoxaText';
import { spacing, TRANSPARENT_HEADER_HEIGHT } from '@/constants/theme';
import { interfaceLanguage, t } from '@/lib/i18n/core';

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
        {interfaceLanguage() === 'en' ? null : (
          <VoxaText variant="body" style={styles.p}>{t('This page is only in English for now.')}</VoxaText>
        )}
        <VoxaText variant="body" style={styles.p}>
          This is a short version of Voxa’s privacy policy. The full policy is on the website.
        </VoxaText>

        <VoxaText variant="lead" style={styles.h2}>
          What you type and save
        </VoxaText>
        <VoxaText variant="body" style={styles.p}>
          Voxa stores your email address, practice messages, corrections, recaps, lessons and
          progress with Supabase, so they are there when you sign in. If you use Google to sign in,
          Google also sends your name and a link to your profile picture. Saved phrases, coach settings
          and what you’re preparing for stay on your phone. When you speak a line, your phone turns it into text. Voxa
          never receives or keeps a recording.
        </VoxaText>

        <VoxaText variant="lead" style={styles.h2}>
          AI companies
        </VoxaText>
        <VoxaText variant="body" style={styles.p}>
          Voxa asks for your permission before it sends practice to an AI company. Groq or
          Google (Gemini) receive your messages, scenario, level and goal, and what you wrote
          about a conversation you’re preparing for. They also get a short note on what you’re working on, with phrases you
          saved, unless you turn that off in Coach settings. ElevenLabs receives
          the text you ask to hear. Voxa doesn’t add your name or email. You can withdraw
          permission at any time in Profile → Share practice with AI.
        </VoxaText>

        <VoxaText variant="lead" style={styles.h2}>
          App use and purchases
        </VoxaText>
        <VoxaText variant="body" style={styles.p}>
          PostHog receives which screens and features are used, how fast they respond, connection
          problems, crash reports and basic device details, without your email or Voxa account ID. If you buy Voxa Plus, the store
          handles your payment. RevenueCat receives your Voxa account ID, purchase history and
          visits to the Voxa Plus screen so your plan works and Voxa can compare versions of
          that screen. Voxa never sees your card details, and it doesn’t show ads.
        </VoxaText>

        <VoxaText variant="lead" style={styles.h2}>
          Deleting your account
        </VoxaText>
        <VoxaText variant="body" style={styles.p}>
          You can permanently delete your account at any time from Profile → Delete account.
          This removes your account, synced practice, corrections, progress and usage records
          from Voxa’s database, and clears practice data stored on this device. It can’t be
          undone. Purchase records at the store and RevenueCat are not removed, and it does not
          cancel a subscription.
        </VoxaText>

        <VoxaButton
          title="Read the full policy"
          variant="ghost"
          onPress={() => void Linking.openURL('https://voxxa.netlify.app/privacy/')}
        />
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
