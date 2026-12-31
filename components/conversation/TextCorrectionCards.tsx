import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { PhraseCard } from '@/components/practice/PhraseCard';
import type { PhraseTools } from '@/components/practice/PhraseActions';
import { VoxaText } from '@/components/ui/VoxaText';
import { palette, spacing } from '@/constants/theme';
import type { ChatCoachCorrection } from '@/lib/ai/providers/types';
import type { PhrasePlayback } from '@/lib/tts/usePhrasePlayback';

type Props = {
  items: ChatCoachCorrection[];
  encouragement?: string;
  playback?: PhrasePlayback;
  tools?: PhraseTools;
};

export function TextCorrectionCards({ items, encouragement, playback, tools }: Props) {
  if (items.length === 0 && !encouragement) return null;

  return (
    <Animated.View entering={FadeIn.duration(180)} style={styles.wrap}>
      {encouragement ? (
        <VoxaText variant="body" style={styles.encouragement}>
          {encouragement}
        </VoxaText>
      ) : null}
      {items.map((correction, index) => (
        <View key={`${index}-${correction.original.slice(0, 8)}`} style={index > 0 && styles.next}>
          <PhraseCard correction={correction} playback={playback} tools={tools} />
        </View>
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.sm,
  },
  encouragement: {
    color: palette.accent,
    fontWeight: '600',
  },
  next: {
    borderTopWidth: 1,
    borderTopColor: palette.line,
    paddingTop: spacing.sm,
  },
});
