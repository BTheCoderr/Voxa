import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChoiceRow } from '@/components/ui/ChoiceRow';
import { GradientBackground } from '@/components/ui/GradientBackground';
import { ScreenLoading } from '@/components/ui/ScreenStates';
import { VoxaText } from '@/components/ui/VoxaText';
import { LAUNCH_LANGUAGES, SCENARIOS, type LaunchLanguage, type ScenarioId } from '@/constants/scenarios';
import { colors, radii, spacing } from '@/constants/theme';
import { trackEvent } from '@/lib/analytics/track';
import { openScenarioPractice } from '@/lib/ai/openPractice';
import { DEFAULT_LAUNCH_LANGUAGE, launchLanguageLabel } from '@/lib/learningPath/display';
import { getPreferredLanguage, setPreferredLanguage } from '@/lib/preferences/storage';

type Filter = 'All' | 'Work' | 'Travel';

const WORK_IDS: ScenarioId[] = ['job_interview', 'business_meeting', 'networking', 'customer_support'];
const TRAVEL_IDS: ScenarioId[] = ['airport', 'restaurant', 'travel'];

export default function LibraryScreen() {
  const insets = useSafeAreaInsets();
  const [language, setLanguage] = useState<LaunchLanguage | undefined>(undefined);
  const [filter, setFilter] = useState<Filter>('All');
  const [pickerOpen, setPickerOpen] = useState(false);

  useFocusEffect(
    useCallback(() => {
      void getPreferredLanguage().then((stored) => {
        setLanguage(stored ?? DEFAULT_LAUNCH_LANGUAGE);
      });
    }, []),
  );

  const effectiveLanguage = language ?? DEFAULT_LAUNCH_LANGUAGE;
  const filtered = useMemo(() => {
    return SCENARIOS.filter((scenario) => {
      if (!scenario.languages.includes(effectiveLanguage)) return false;
      if (filter === 'Work') return WORK_IDS.includes(scenario.id);
      if (filter === 'Travel') return TRAVEL_IDS.includes(scenario.id);
      return true;
    });
  }, [effectiveLanguage, filter]);

  if (language === undefined) {
    return <ScreenLoading message="Loading conversations…" />;
  }

  return (
    <GradientBackground>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.xxl },
        ]}>
        <VoxaText variant="hero">Conversations</VoxaText>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Language ${launchLanguageLabel(effectiveLanguage)}`}
          onPress={() => setPickerOpen((open) => !open)}
          style={styles.languageChip}>
          <VoxaText variant="caption" style={styles.languageLabel}>
            {launchLanguageLabel(effectiveLanguage)} ▾
          </VoxaText>
        </Pressable>

        {pickerOpen
          ? LAUNCH_LANGUAGES.map((item) => (
              <ChoiceRow
                key={item.id}
                label={item.label}
                selected={item.id === effectiveLanguage}
                onPress={() => {
                  setLanguage(item.id);
                  setPickerOpen(false);
                  void setPreferredLanguage(item.id);
                  trackEvent('learning_path_selected', { language: item.id });
                }}
              />
            ))
          : null}

        <View style={styles.filters}>
          {(['All', 'Work', 'Travel'] as Filter[]).map((item) => {
            const active = filter === item;
            return (
              <Pressable
                key={item}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => setFilter(item)}
                style={[styles.filter, active && styles.filterActive]}>
                <VoxaText variant="caption" style={styles.filterLabel}>
                  {item}
                </VoxaText>
              </Pressable>
            );
          })}
        </View>

        {filtered.map((scenario) => (
          <ChoiceRow
            key={scenario.id}
            label={scenario.title}
            onPress={() => {
              openScenarioPractice(scenario.id, effectiveLanguage, {}, 'scenario_library');
            }}
          />
        ))}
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
    marginVertical: spacing.sm,
  },
  languageLabel: {
    color: colors.plum,
    fontWeight: '700',
  },
  filters: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  filter: {
    minHeight: 36,
    borderRadius: radii.full,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.line,
  },
  filterActive: {
    backgroundColor: colors.lavender,
    borderColor: colors.lavender,
  },
  filterLabel: {
    color: colors.plum,
    fontWeight: '700',
  },
});
