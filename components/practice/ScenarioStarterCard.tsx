import { Pressable, StyleSheet } from 'react-native';

import { TranslationHelp } from '@/components/practice/TranslationHelp';
import { GlassPanel } from '@/components/ui/GlassPanel';
import { VoxaText } from '@/components/ui/VoxaText';
import { palette, radii, spacing } from '@/constants/theme';
import type { ScenarioStarter } from '@/lib/practice/scenarioStarter';

type Props = {
  starter: ScenarioStarter;
  onUseSuggestedReply: (text: string) => void;
};

/** Shown under the opening question until the learner sends a first reply. */
export function ScenarioStarterCard({ starter, onUseSuggestedReply }: Props) {
  const { promptEnglish, suggestedEnglish, suggestedUserReply } = starter;
  const english = [promptEnglish, suggestedEnglish && `Try this: ${suggestedEnglish}`].filter(Boolean).join('\n');

  return (
    <GlassPanel style={styles.card}>
      <VoxaText variant="lead" style={styles.title}>
        {starter.starterTitle}
      </VoxaText>
      <VoxaText variant="body">{starter.starterPrompt}</VoxaText>
      {suggestedUserReply ? (
        <Pressable
          accessibilityRole="button"
          accessibilityHint="Puts this reply in the text box so you can edit it"
          onPress={() => onUseSuggestedReply(suggestedUserReply)}
          style={({ pressed }) => [styles.suggestion, pressed && styles.pressed]}>
          <VoxaText variant="caption" style={styles.label}>
            Try this
          </VoxaText>
          <VoxaText variant="body">{suggestedUserReply}</VoxaText>
        </Pressable>
      ) : null}
      {english ? <TranslationHelp translation={english} /> : null}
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
