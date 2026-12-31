import { StyleSheet, View } from 'react-native';

import { PhraseCard } from '@/components/practice/PhraseCard';
import type { PhraseTools } from '@/components/practice/PhraseActions';
import { VoiceWave } from '@/components/ui/VoiceWave';
import { VoxaButton } from '@/components/ui/VoxaButton';
import { VoxaText } from '@/components/ui/VoxaText';
import { palette, spacing } from '@/constants/theme';
import type { ChatCoachCorrection, SessionCoachReview } from '@/lib/ai/providers/types';
import type { PhrasePlayback } from '@/lib/tts/usePhrasePlayback';
import { t } from '@/lib/i18n/core';

type Props = {
  review: SessionCoachReview;
  correction?: ChatCoachCorrection | null;
  playback?: PhrasePlayback;
  tools?: PhraseTools;
  languageLabel: string;
  durationLabel: string;
  xpEarned: number;
  onPracticeNext: () => void;
  onHistory: () => void;
  onDone: () => void;
};

export function CoachRecap({
  review,
  correction,
  playback,
  tools,
  languageLabel,
  durationLabel,
  xpEarned,
  onPracticeNext,
  onHistory,
  onDone,
}: Props) {
  return (
    <View>
      <VoxaText variant="hero" accessibilityRole="header">
        {review.headline}
      </VoxaText>
      <VoxaText variant="body">{t('{durationLabel} · {languageLabel} · +{xpEarned} XP', { durationLabel, languageLabel, xpEarned })}</VoxaText>
      <VoiceWave style={styles.wave} />

      {correction?.improved ? (
        <View style={styles.section}>
          <VoxaText variant="title">{t('One phrase to keep')}</VoxaText>
          <PhraseCard correction={correction} playback={playback} tools={tools} />
        </View>
      ) : null}

      <RecapPoint title={t('What worked')} body={review.strength} />
      <RecapPoint title={t('Work on next')} body={review.focus} />
      <RecapPoint title={t('Next time')} body={review.nextMission} />

      <VoxaButton title={t('Practice this next')} onPress={onPracticeNext} containerStyle={styles.primary} />
      <VoxaButton title={t('See past sessions')} variant="plain" onPress={onHistory} />
      <VoxaButton title={t('Done')} variant="plain" onPress={onDone} />
    </View>
  );
}

function RecapPoint({ title, body }: { title: string; body: string }) {
  return (
    <View style={[styles.section, styles.divided]}>
      <VoxaText variant="lead" style={styles.pointTitle}>
        {title}
      </VoxaText>
      <VoxaText variant="body">{body}</VoxaText>
    </View>
  );
}

const styles = StyleSheet.create({
  wave: {
    marginVertical: spacing.sm,
  },
  section: {
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  divided: {
    borderTopWidth: 1,
    borderTopColor: palette.line,
    paddingTop: spacing.md,
  },
  pointTitle: {
    fontWeight: '700',
  },
  primary: {
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
});
