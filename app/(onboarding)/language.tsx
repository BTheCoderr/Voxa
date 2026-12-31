import { useState } from 'react';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BetaDisclaimer } from '@/components/ui/BetaDisclaimer';
import { ChoiceSheet } from '@/components/ui/ChoiceSheet';
import { GlassPanel } from '@/components/ui/GlassPanel';
import { GradientBackground } from '@/components/ui/GradientBackground';
import { SettingRow } from '@/components/ui/SettingRow';
import { VoxaButton } from '@/components/ui/VoxaButton';
import { VoxaText } from '@/components/ui/VoxaText';
import type { LanguageCode } from '@/constants/languages';
import type { LaunchLanguage } from '@/constants/scenarios';
import { palette, radii, spacing } from '@/constants/theme';
import { AVAILABLE_COACHING_LANGUAGES, AVAILABLE_LANGUAGES } from '@/lib/languages/available';
import { setCoachingPreferences, useCoachingPreferences } from '@/lib/preferences/coaching';
import { setPreferredLanguage } from '@/lib/preferences/storage';
import { t } from '@/lib/i18n/core';

export default function LanguageScreen() {
  const insets = useSafeAreaInsets();
  const { coachingLanguage } = useCoachingPreferences();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<LaunchLanguage | null>(null);

  return (
    <GradientBackground>
      <ScrollView contentContainerStyle={[styles.scroll, { paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.xl }]} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <VoxaText variant="caption" style={styles.overline}>{t('Step 1 of 4')}</VoxaText>
          <VoxaText variant="title">{t('Choose your focus language')}</VoxaText>
          <VoxaText variant="body">{t('We will tune scenarios, prompts, and feedback for this track.')}</VoxaText>
        </View>

        <View style={styles.list}>
          {AVAILABLE_LANGUAGES.map((lang) => {
            const active = selected === lang.id;
            return (
              <Pressable
                key={lang.id}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => setSelected(lang.id)} style={styles.row}>
                <GlassPanel
                  tone={active ? 'lavender' : 'ivory'}
                  style={[
                    styles.card,
                    active && styles.cardActive,
                  ]}>
                  <VoxaText variant="title" style={styles.langTitle}>
                    {t(lang.label)}
                  </VoxaText>
                  <VoxaText variant="muted">{t(lang.hint)}</VoxaText>
                </GlassPanel>
              </Pressable>
            );
          })}
        </View>

        {AVAILABLE_COACHING_LANGUAGES.length > 1 ? (
          <>
            <SettingRow
              icon="language-outline"
              label={t('Explain things in')}
              value={AVAILABLE_COACHING_LANGUAGES.find(({ code }) => code === coachingLanguage)?.nativeName}
              onPress={() => setOpen(true)}
            />
            <ChoiceSheet<LanguageCode>
              visible={open}
              title={t('Your strongest language')}
              choices={AVAILABLE_COACHING_LANGUAGES.map(({ code, label, nativeName }) => ({ id: code, label: nativeName, hint: t(label) }))}
              value={coachingLanguage}
              onSelect={(code) => void setCoachingPreferences({ coachingLanguage: code })}
              onClose={() => setOpen(false)}
            />
          </>
        ) : null}

        <VoxaButton
          title={t('Continue')}
          disabled={!selected}
          onPress={async () => {
            if (!selected) return;
            await setPreferredLanguage(selected);
            router.push('/(onboarding)/goals');
          }}
        />
        <BetaDisclaimer compact />
      </ScrollView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  scroll: {
    paddingHorizontal: spacing.lg,
    gap: spacing.lg,
  },
  header: {
    gap: spacing.sm,
  },
  overline: {
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  list: {
    gap: spacing.sm,
  },
  row: {
    borderRadius: radii.lg,
  },
  card: {
    borderWidth: 2,
    borderColor: 'transparent',
  },
  cardActive: {
    borderColor: palette.selectedAccent,
  },
  langTitle: {
    marginBottom: spacing.xs,
    fontSize: 18,
  },
});
