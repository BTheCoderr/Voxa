import { StyleSheet, View } from 'react-native';

import { PhraseCard } from '@/components/practice/PhraseCard';
import type { PhraseTools } from '@/components/practice/PhraseActions';
import { VoiceWave } from '@/components/ui/VoiceWave';
import { VoxaButton } from '@/components/ui/VoxaButton';
import { VoxaText } from '@/components/ui/VoxaText';
import { palette, spacing } from '@/constants/theme';
import type { ChatCoachCorrection, SessionCoachReview } from '@/lib/ai/providers/types';
import type { PhrasePlayback } from '@/lib/tts/usePhrasePlayback';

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
      <VoxaText variant="body">
        {durationLabel} · {languageLabel} · +{xpEarned} XP
      </VoxaText>
      <VoiceWave style={styles.wave} />

      {correction?.improved ? (
        <View style={styles.section}>
          <VoxaText variant="title">One phrase to keep</VoxaText>
          <PhraseCard correction={correction} playback={playback} tools={tools} />
        </View>
      ) : null}

      <RecapPoint title="What worked" body={review.strength} />
      <RecapPoint title="Work on next" body={review.focus} />
      <RecapPoint title="Next time" body={review.nextMission} />

      <VoxaButton title="Practice this next" onPress={onPracticeNext} containerStyle={styles.primary} />
      <VoxaButton title="See past sessions" variant="plain" onPress={onHistory} />
      <VoxaButton title="Done" variant="plain" onPress={onDone} />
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
