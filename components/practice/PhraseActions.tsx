import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { TextLink } from '@/components/ui/TextLink';
import { VoxaText } from '@/components/ui/VoxaText';
import { spacing } from '@/constants/theme';
import type { ChatCoachCorrection } from '@/lib/ai/providers/types';
import { trackEvent } from '@/lib/analytics/track';
import { usePhrasebook } from '@/lib/phrases/usePhrasebook';
import { compareRepeat } from '@/lib/speech/transcript';
import { useDictation } from '@/lib/speech/useDictation';
import { directionStyle } from '@/lib/text/direction';

export type PhraseTools = {
  path: string;
  /** What the phone listens for. Null when it has no matching language. */
  locale: string | null;
  pauseSeconds: number | null;
  /** Puts the learner back in the text box to say their line another way. */
  onRetry?: (correction: ChatCoachCorrection) => void;
};

type Props = { correction: ChatCoachCorrection; tools: PhraseTools };

/** Keep a corrected phrase, say it aloud, or try the line again. */
export function PhraseActions({ correction, tools }: Props) {
  const { explanation, improved, meaning, original } = correction;
  const { path, locale, pauseSeconds, onRetry } = tools;
  const { isSaved, toggle } = usePhrasebook();
  const saved = isSaved(path, improved);
  const [heard, setHeard] = useState<string | null>(null);
  const dictation = useDictation({
    locale,
    pauseSeconds,
    onDone: (text) => {
      setHeard(text);
      trackEvent('phrase_repeated', { learning_path: path });
    },
  });

  return (
    <View>
      <View style={styles.row}>
        <TextLink
          icon={saved ? 'bookmark' : 'bookmark-outline'}
          label={saved ? 'Saved' : 'Save phrase'}
          selected={saved}
          accessibilityLabel={`${saved ? 'Remove from saved phrases' : 'Save phrase'}: ${improved}`}
          onPress={() => void toggle({ kind: 'correction', path, text: improved, meaning, note: explanation, original })}
        />
        {dictation.available ? (
          <TextLink
            icon={dictation.listening ? 'stop-circle-outline' : 'mic-outline'}
            label={dictation.listening ? 'Done' : heard ? 'Say it again' : 'Say it aloud'}
            onPress={dictation.listening ? dictation.finish : () => void dictation.start()}
          />
        ) : null}
        {onRetry ? <TextLink icon="refresh-outline" label="Try my line again" onPress={() => onRetry(correction)} /> : null}
      </View>
      {dictation.listening ? (
        <VoxaText variant="body" accessibilityLiveRegion="polite">
          {dictation.heard || 'Listening…'}
        </VoxaText>
      ) : heard ? (
        <RepeatResult target={improved} heard={heard} />
      ) : null}
      {dictation.error ? <VoxaText variant="caption">{dictation.error}</VoxaText> : null}
    </View>
  );
}

/** Says what the phone wrote down. A word it missed is not a mistake, so nothing here is a score. */
function RepeatResult({ target, heard }: { target: string; heard: string }) {
  const missed = compareRepeat(target, heard).filter((word) => !word.heard);
  return (
    <View style={styles.result} accessibilityLiveRegion="polite">
      <VoxaText variant="caption">Your phone heard</VoxaText>
      <VoxaText variant="lead" style={directionStyle(heard)}>
        {heard}
      </VoxaText>
      <VoxaText variant="caption">
        {missed.length === 0
          ? 'It caught every word.'
          : `It didn’t catch: ${missed.map(({ text }) => text).join(', ')}. Phones mishear accents and noise, so this isn’t a pronunciation score.`}
      </VoxaText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: spacing.lg,
  },
  result: {
    gap: spacing.xs,
    paddingBottom: spacing.sm,
  },
});
