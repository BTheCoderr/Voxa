import { router } from 'expo-router';
import { useEffect, useState } from 'react';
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
import { interfaceLanguage, t } from '@/lib/i18n/core';
import { INTERFACE_LANGUAGE_NAMES } from '@/lib/i18n/choose';
import { INTERFACE_LANGUAGES } from '@/lib/i18n/setup';
import { InterfaceLanguageSheet } from '@/components/settings/InterfaceLanguageSheet';
import { TextLink } from '@/components/ui/TextLink';
import { useScreenReady } from '@/lib/perf/perf';

export default function WelcomeScreen() {
  const insets = useSafeAreaInsets();
  const [choosing, setChoosing] = useState(false);
  useScreenReady('welcome', true);
  useEffect(() => {
    trackEvent('onboarding_started');
  }, []);
  return (
    <GradientBackground tone="plum">
      <View style={[styles.container, { paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.xl }]}>
        <View style={styles.copy}>
          <View style={styles.top}>
            <BrandHeader />
            {INTERFACE_LANGUAGES.length > 1 ? (
              <TextLink
                icon="globe-outline"
                label={INTERFACE_LANGUAGE_NAMES[interfaceLanguage()]}
                accessibilityLabel={t('App language')}
                onPress={() => setChoosing(true)}
              />
            ) : null}
          </View>
          <VoiceWave style={styles.wave} />
          <VoxaText variant="hero">{t('Practice before it matters.')}</VoxaText>
          <VoxaText variant="lead">{t('Rehearse interviews, meetings and everyday conversations with an AI coach.')}</VoxaText>
        </View>

        <VoxaButton title={t('Begin')} onPress={() => router.push('/(onboarding)/language')} containerStyle={styles.cta} />
        <BetaDisclaimer compact />
        <VoxaText variant="muted" style={styles.disclaimer}>{t('Short daily sessions. Supportive corrections. No judgment — just steady progress.')}</VoxaText>
      </View>
      <InterfaceLanguageSheet visible={choosing} onClose={() => setChoosing(false)} />
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  container: {
    flex: 1,
    paddingHorizontal: spacing.lg,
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
