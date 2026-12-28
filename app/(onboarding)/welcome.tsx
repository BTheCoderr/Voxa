import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BrandHeader } from '@/components/brand/BrandHeader';
import { ChoiceRow } from '@/components/ui/ChoiceRow';
import { GradientBackground } from '@/components/ui/GradientBackground';
import { VoxaButton } from '@/components/ui/VoxaButton';
import { VoxaText } from '@/components/ui/VoxaText';
import { LAUNCH_LANGUAGES, SCENARIOS, type LaunchLanguage, type ScenarioId } from '@/constants/scenarios';
import { colors, radii, spacing } from '@/constants/theme';
import { trackEvent } from '@/lib/analytics/track';
import { openTextPractice, presentPracticeModeChoice } from '@/lib/ai/openPractice';
import { setOnboardingComplete } from '@/lib/onboarding/storage';
import { getPreferredLanguage, setPreferredLanguage } from '@/lib/preferences/storage';
import { toApiLearningPath } from '@/lib/realtime/learningPath';

const SETUP_SCENARIOS: ScenarioId[] = ['job_interview', 'business_meeting', 'networking'];

export default function WelcomeScreen() {
  const insets = useSafeAreaInsets();
  const [language, setLanguage] = useState<LaunchLanguage>('english_business');
  const [scenarioId, setScenarioId] = useState<ScenarioId>('job_interview');
  const [pickerOpen, setPickerOpen] = useState(false);

  useEffect(() => {
    trackEvent('onboarding_started');
    void getPreferredLanguage().then((stored) => {
      if (stored) setLanguage(stored);
    });
  }, []);

  const languageLabel = useMemo(
    () => LAUNCH_LANGUAGES.find((item) => item.id === language)?.label ?? 'Business English',
    [language],
  );

  const finishSetup = async (mode: 'choose' | 'text') => {
    await setPreferredLanguage(language);
    await setOnboardingComplete(true);
    trackEvent('learning_path_selected', { language });
    trackEvent('onboarding_completed');
    if (mode === 'text') {
      trackEvent('scenario_selected', {
        scenario_id: scenarioId,
        mode: 'text',
        learning_path: language,
        source: 'onboarding_setup',
      });
      trackEvent('practice_started', { scenario_id: scenarioId, mode: 'text', source: 'onboarding_setup' });
      router.replace({
        pathname: '/(app)/text-practice/[scenarioId]',
        params: { scenarioId, path: toApiLearningPath(language) },
      });
      return;
    }
    presentPracticeModeChoice(scenarioId, language, {}, 'onboarding_setup', 'replace');
  };

  return (
    <GradientBackground>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.xl },
        ]}>
        <BrandHeader showProfile={false} />
        <Pressable
          accessibilityRole="button"
          onPress={() => setPickerOpen((open) => !open)}
          style={styles.languageChip}>
          <VoxaText variant="caption" style={styles.languageLabel}>
            {languageLabel} ▾
          </VoxaText>
        </Pressable>
        {pickerOpen
          ? LAUNCH_LANGUAGES.map((item) => (
              <ChoiceRow
                key={item.id}
                label={item.label}
                selected={item.id === language}
                onPress={() => {
                  setLanguage(item.id);
                  setPickerOpen(false);
                }}
              />
            ))
          : null}

        <VoxaText variant="hero" style={styles.title}>
          What’s coming up?
        </VoxaText>

        {SETUP_SCENARIOS.map((id) => {
          const scenario = SCENARIOS.find((item) => item.id === id);
          if (!scenario) return null;
          return (
            <ChoiceRow
              key={id}
              label={scenario.title}
              selected={scenarioId === id}
              onPress={() => setScenarioId(id)}
            />
          );
        })}

        <View style={styles.actions}>
          <VoxaButton
            title="Start practice"
            onPress={() => void finishSetup('choose')}
            accessibilityHint="Choose text or live voice practice"
          />
          <VoxaButton
            title="Practice by text"
            variant="ghost"
            onPress={() => void finishSetup('text')}
            accessibilityHint="Skip voice and open text practice"
          />
          <VoxaText variant="caption" style={styles.privacy}>
            Microphone access is requested only when you start a voice session.
          </VoxaText>
        </View>
      </ScrollView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  scroll: {
    paddingHorizontal: spacing.xl,
    gap: spacing.sm,
  },
  languageChip: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: colors.apricot,
    borderRadius: radii.full,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  languageLabel: {
    color: colors.plum,
    fontWeight: '700',
  },
  title: {
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  actions: {
    marginTop: spacing.xxl,
    gap: spacing.sm,
  },
  privacy: {
    textAlign: 'center',
  },
});
