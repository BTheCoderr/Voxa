import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { TextLink } from '@/components/ui/TextLink';
import { VoxaText } from '@/components/ui/VoxaText';
import { spacing } from '@/constants/theme';
import type { ChatCoachCorrection } from '@/lib/ai/providers/types';
import { trackEvent } from '@/lib/analytics/track';
import type { PhraseKind } from '@/lib/phrases/phrasebook';
import { usePhrasebook } from '@/lib/phrases/usePhrasebook';
import { compareRepeat } from '@/lib/speech/transcript';
import { useDictation } from '@/lib/speech/useDictation';
import { directionStyle } from '@/lib/text/direction';
import { t } from '@/lib/i18n/core';

export type PhraseTools = {
  path: string;
  /** What the phone listens for. Null when it has no matching language. */
  locale: string | null;
  pauseSeconds: number | null;
  /** Puts the learner back in the text box to say their line another way. */
  onRetry?: (correction: ChatCoachCorrection) => void;
};

type Props = {
  correction: ChatCoachCorrection;
  tools: PhraseTools;
  /** How it is kept in the saved phrases. */
  kind?: PhraseKind;
};

/** Keep a corrected phrase, say it aloud, or try the line again. */
export function PhraseActions({ correction, kind = 'correction', tools }: Props) {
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
          label={saved ? t('Saved') : t('Save phrase')}
          selected={saved}
          accessibilityLabel={`${saved ? t('Remove from saved phrases') : t('Save phrase')}: ${improved}`}
          onPress={() => void toggle({ kind, path, text: improved, meaning, note: explanation || undefined, original: original || undefined })}
        />
        {dictation.available ? (
          <TextLink
            icon={dictation.listening ? 'stop-circle-outline' : 'mic-outline'}
            label={dictation.listening ? t('Done') : heard ? t('Say it again') : t('Say it aloud')}
            onPress={dictation.listening ? dictation.finish : () => void dictation.start()}
          />
        ) : null}
        {onRetry ? <TextLink icon="refresh-outline" label={t('Try my line again')} onPress={() => onRetry(correction)} /> : null}
      </View>
      {dictation.listening ? (
        <VoxaText variant="body" accessibilityLiveRegion="polite">
          {dictation.heard || t('Listening…')}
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
      <VoxaText variant="caption">{t('Your phone heard')}</VoxaText>
      <VoxaText variant="lead" style={directionStyle(heard, true)}>
        {heard}
      </VoxaText>
      <VoxaText variant="caption">
        {missed.length === 0
          ? t('It caught every word.')
          : t('It didn’t catch: {words}. Phones mishear accents and noise, so this isn’t a pronunciation score.', { words: missed.map(({ text }) => text).join(t(', ')) })}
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
