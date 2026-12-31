import { Linking, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GradientBackground } from '@/components/ui/GradientBackground';
import { VoxaButton } from '@/components/ui/VoxaButton';
import { VoxaText } from '@/components/ui/VoxaText';
import { spacing, TRANSPARENT_HEADER_HEIGHT } from '@/constants/theme';
import { interfaceLanguage, t } from '@/lib/i18n/core';

export default function TermsScreen() {
  const insets = useSafeAreaInsets();

  return (
    <GradientBackground>
      <ScrollView
        contentContainerStyle={[
          styles.body,
          { paddingTop: insets.top + TRANSPARENT_HEADER_HEIGHT, paddingBottom: insets.bottom + spacing.xl },
        ]}>
        <VoxaText variant="title">Terms of Use</VoxaText>
        {interfaceLanguage() === 'en' ? null : (
          <VoxaText variant="body" style={styles.p}>{t('This page is only in English for now.')}</VoxaText>
        )}
        <VoxaText variant="body" style={styles.p}>
          This is a short version of Voxa’s terms. The full terms are on the website.
        </VoxaText>

        <VoxaText variant="lead" style={styles.h2}>
          A practice tool
        </VoxaText>
        <VoxaText variant="body" style={styles.p}>
          Voxa is not a certified language test, a professional translator, or a replacement for
          a qualified teacher.
        </VoxaText>

        <VoxaText variant="lead" style={styles.h2}>
          AI can be wrong
        </VoxaText>
        <VoxaText variant="body" style={styles.p}>
          Replies, corrections, suggestions and progress trends can be incomplete or incorrect.
          Use your judgment, especially before relying on wording for work, legal, medical,
          financial or safety matters.
        </VoxaText>

        <VoxaText variant="lead" style={styles.h2}>
          Your account
        </VoxaText>
        <VoxaText variant="body" style={styles.p}>
          Keep your sign-in details private. You are responsible for what happens through your
          account. Do not use Voxa to submit unlawful, abusive or harmful content.
        </VoxaText>

        <VoxaText variant="lead" style={styles.h2}>
          Voxa Plus
        </VoxaText>
        <VoxaText variant="body" style={styles.p}>
          Voxa Plus is an optional subscription. Each account gets one free practice with the AI coach, and Plus lets you keep practicing, up to a daily limit. The
          price and length of each plan are shown before you buy. Payment is charged to your
          store account, and the plan renews automatically until you cancel, at least 24 hours
          before it renews, in your store account settings. A free trial or lower first price
          renews at the regular price. Deleting your Voxa account does not cancel a
          subscription.
        </VoxaText>

        <VoxaText variant="lead" style={styles.h2}>
          Availability and changes
        </VoxaText>
        <VoxaText variant="body" style={styles.p}>
          Voxa depends on the internet and other companies’ services, so features may
          occasionally be unavailable, delayed or changed. What is free, and other features, can change.
        </VoxaText>

        <VoxaButton
          title="Read the full terms"
          variant="ghost"
          onPress={() => void Linking.openURL('https://voxxa.netlify.app/terms/')}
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
