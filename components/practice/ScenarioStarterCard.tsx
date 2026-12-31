import { Pressable, StyleSheet } from 'react-native';

import { TranslationHelp } from '@/components/practice/TranslationHelp';
import { GlassPanel } from '@/components/ui/GlassPanel';
import { VoxaText } from '@/components/ui/VoxaText';
import { palette, radii, spacing } from '@/constants/theme';
import { COACHING_LANGUAGES } from '@/constants/languages';
import type { ScenarioStarter } from '@/lib/practice/scenarioStarter';
import { t } from '@/lib/i18n/core';

type Props = {
  starter: ScenarioStarter;
  onUseSuggestedReply: (text: string) => void;
};

/** Shown under the opening question until the learner sends a first reply. */
export function ScenarioStarterCard({ starter, onUseSuggestedReply }: Props) {
  const { promptEnglish, suggestedEnglish, suggestedUserReply } = starter;
  const help = [promptEnglish, suggestedEnglish].filter(Boolean).join('\n');
  const language = COACHING_LANGUAGES.find(({ code }) => code === starter.helpLanguage)?.label;

  return (
    <GlassPanel style={styles.card}>
      <VoxaText variant="lead" style={styles.title}>
        {t(starter.starterTitle)}
      </VoxaText>
      <VoxaText variant="body">{t(starter.starterPrompt)}</VoxaText>
      {suggestedUserReply ? (
        <Pressable
          accessibilityRole="button"
          accessibilityHint={t('Puts this reply in the text box so you can edit it')}
          onPress={() => onUseSuggestedReply(suggestedUserReply)}
          style={({ pressed }) => [styles.suggestion, pressed && styles.pressed]}>
          <VoxaText variant="caption" style={styles.label}>{t('Try this')}</VoxaText>
          <VoxaText variant="body">{suggestedUserReply}</VoxaText>
        </Pressable>
      ) : null}
      {help ? <TranslationHelp translation={help} language={t(language ?? 'English')} /> : null}
    </GlassPanel>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.xs,
  },
  title: {
    fontWeight: '700',
  },
  suggestion: {
    marginTop: spacing.xs,
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: palette.fill,
  },
  pressed: {
    opacity: 0.7,
  },
  label: {
    color: palette.accent,
    fontWeight: '700',
  },
});
