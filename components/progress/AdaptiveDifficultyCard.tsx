import { StyleSheet, View } from 'react-native';

import { GlassPanel } from '@/components/ui/GlassPanel';
import { VoxaButton } from '@/components/ui/VoxaButton';
import { VoxaText } from '@/components/ui/VoxaText';
import { palette, radii, spacing } from '@/constants/theme';
import {
  practiceLevelLabel,
  type DifficultyRecommendation,
} from '@/lib/progress/adaptiveDifficulty';
import { t } from '@/lib/i18n/core';

type Props = {
  recommendation: DifficultyRecommendation;
  onApplySuggested: () => void;
};

export function AdaptiveDifficultyCard({ recommendation, onApplySuggested }: Props) {
  const hasSuggestion = Boolean(recommendation.suggestedLevel);

  return (
    <GlassPanel style={styles.card}>
      <VoxaText variant="caption" style={styles.overline}>{t('Adaptive difficulty')}</VoxaText>
      <VoxaText variant="title">{recommendation.headline}</VoxaText>
      <VoxaText variant="body" style={styles.summary}>
        {recommendation.summary}
      </VoxaText>

      <View style={styles.metrics}>
        <View style={styles.metric}>
          <VoxaText variant="lead" style={styles.metricValue}>
            {recommendation.sessionsAnalyzed}
          </VoxaText>
          <VoxaText variant="caption">{t('recent sessions')}</VoxaText>
        </View>
        <View style={styles.metric}>
          <VoxaText variant="lead" style={styles.metricValue}>
            {recommendation.userTurnsAnalyzed}
          </VoxaText>
          <VoxaText variant="caption">{t('learner turns')}</VoxaText>
        </View>
      </View>

      <VoxaText variant="caption" style={styles.note}>{t('Current: {level}. Voxa uses saved corrections only as one practice signal—not as a test score.', { level: practiceLevelLabel(recommendation.currentLevel) })}</VoxaText>

      {hasSuggestion && recommendation.suggestedLevel ? (
        <VoxaButton
          title={t('Switch to {level}', { level: practiceLevelLabel(recommendation.suggestedLevel) })}
          onPress={onApplySuggested}
          containerStyle={styles.button}
        />
      ) : null}
    </GlassPanel>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radii.xl },
  overline: {
    color: palette.accent,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: spacing.xs,
  },
  summary: { marginTop: spacing.sm },
  metrics: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg },
  metric: {
    flex: 1,
    padding: spacing.sm,
    borderRadius: radii.md,
    backgroundColor: palette.fill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.line,
  },
  metricValue: { color: palette.textPrimary, fontWeight: '800' },
  note: { marginTop: spacing.md },
  button: { marginTop: spacing.lg },
});