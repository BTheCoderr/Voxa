import { router } from 'expo-router';
import { useCallback, useRef, useState, type ReactNode } from 'react';
import { Modal, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GradientBackground } from '@/components/ui/GradientBackground';
import { VoxaButton } from '@/components/ui/VoxaButton';
import { VoxaText } from '@/components/ui/VoxaText';
import { palette, spacing } from '@/constants/theme';
import { hasAiConsent, setAiConsent } from '@/lib/ai/consent';
import { isVoicePracticeMode } from '@/lib/ai/mode';
import { trackEvent } from '@/lib/analytics/track';
import { t } from '@/lib/i18n/core';

/**
 * Must match what the Edge Functions in `supabase/functions` send, and the privacy policy. OpenAI is
 * listed only in voice builds: bump the version in `lib/ai/consent.ts` before releasing one.
 */
const AI_COMPANIES = [
  {
    name: t('Groq or Google (Gemini)'),
    detail:
      isVoicePracticeMode()
      ? t('What you type, the transcript of a voice session, and your scenario, level and goal. They write replies, corrections and recaps.')
      : t('What you type or say to your phone, your scenario, level and goal, and a short note on what you’re working on, with phrases you saved. They write replies, corrections and recaps. You can turn the note off in Coach settings.'),
  },
  ...(isVoicePracticeMode()
    ? [
        {
          name: 'OpenAI',
          detail:
            t('Your voice during a live voice session, and your scenario, level and goal. It holds the spoken conversation.'),
        },
      ]
    : []),
  {
    name: 'ElevenLabs',
    detail: t('The text of a reply or phrase you ask to hear. It reads it aloud.'),
  },
];

export type RequestAiConsent = () => Promise<boolean>;

/**
 * Asks for permission before anything is shared with an AI company. Render `consentScreen` in the
 * screen that asks: a modal mounted at the app root can't open above a full-screen practice session.
 */
export function useAiConsent(): { requestAiConsent: RequestAiConsent; consentScreen: ReactNode } {
  const [visible, setVisible] = useState(false);
  const resolveRef = useRef<((granted: boolean) => void) | null>(null);

  const requestAiConsent = useCallback(async () => {
    if (await hasAiConsent()) return true;
    resolveRef.current?.(false);
    setVisible(true);
    return new Promise<boolean>((resolve) => {
      resolveRef.current = resolve;
    });
  }, []);

  const finish = async (granted: boolean) => {
    if (granted) await setAiConsent(true);
    trackEvent('ai_consent_answered', { granted });
    setVisible(false);
    resolveRef.current?.(granted);
    resolveRef.current = null;
  };

  const consentScreen = (
    <AiConsentScreen
      visible={visible}
      onAgree={() => void finish(true)}
      onDecline={() => void finish(false)}
      onPrivacy={() => {
        void finish(false).then(() => router.push('/legal/privacy'));
      }}
    />
  );

  return { requestAiConsent, consentScreen };
}

type ScreenProps = {
  visible: boolean;
  onAgree: () => void;
  onDecline: () => void;
  onPrivacy: () => void;
};

function AiConsentScreen({ visible, onAgree, onDecline, onPrivacy }: ScreenProps) {
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onDecline}>
      <GradientBackground>
        <ScrollView contentContainerStyle={[styles.body, { paddingTop: insets.top + spacing.xl }]}>
          <VoxaText variant="title" accessibilityRole="header">{t('Can Voxa share your practice with AI companies?')}</VoxaText>
          <VoxaText variant="body">{t('Voxa’s coach runs on AI from other companies. If you agree, Voxa sends them only what each one needs:')}</VoxaText>
          {AI_COMPANIES.map((company) => (
            <View key={company.name} style={styles.company}>
              <VoxaText variant="lead" style={styles.name}>
                {company.name}
              </VoxaText>
              <VoxaText variant="body">{company.detail}</VoxaText>
            </View>
          ))}
          <VoxaText variant="body">{t('Voxa doesn’t add your name or email. Nothing is sent to these companies unless you agree, and you can change this any time in Profile.')}</VoxaText>
        </ScrollView>
        <View style={[styles.actions, { paddingBottom: insets.bottom + spacing.md }]}>
          <VoxaButton title={t('Agree and continue')} onPress={onAgree} />
          <VoxaButton title={t('Not now')} variant="ghost" onPress={onDecline} />
          <VoxaButton title={t('Read about privacy')} variant="plain" onPress={onPrivacy} />
        </View>
      </GradientBackground>
    </Modal>
  );
}

const styles = StyleSheet.create({
  body: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    gap: spacing.md,
  },
  company: {
    paddingTop: spacing.md,
    gap: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: palette.line,
  },
  name: {
    fontWeight: '700',
  },
  actions: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    gap: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: palette.line,
  },
});
