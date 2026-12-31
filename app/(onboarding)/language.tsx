import { useState } from 'react';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BetaDisclaimer } from '@/components/ui/BetaDisclaimer';
import { GlassPanel } from '@/components/ui/GlassPanel';
import { GradientBackground } from '@/components/ui/GradientBackground';
import { VoxaButton } from '@/components/ui/VoxaButton';
import { VoxaText } from '@/components/ui/VoxaText';
import type { LaunchLanguage } from '@/constants/scenarios';
import { palette, radii, spacing } from '@/constants/theme';
import { AVAILABLE_LANGUAGES } from '@/lib/languages/available';
import { setPreferredLanguage } from '@/lib/preferences/storage';

export default function LanguageScreen() {
  const insets = useSafeAreaInsets();
  const [selected, setSelected] = useState<LaunchLanguage | null>(null);

  return (
    <GradientBackground>
      <ScrollView contentContainerStyle={[styles.scroll, { paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.xl }]} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <VoxaText variant="caption" style={styles.overline}>
            Step 1 of 4
          </VoxaText>
          <VoxaText variant="title">Choose your focus language</VoxaText>
          <VoxaText variant="body">We will tune scenarios, prompts, and feedback for this track.</VoxaText>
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
                    {lang.label}
                  </VoxaText>
                  <VoxaText variant="muted">{lang.hint}</VoxaText>
                </GlassPanel>
              </Pressable>
            );
          })}
        </View>

        <VoxaButton
          title="Continue"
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
