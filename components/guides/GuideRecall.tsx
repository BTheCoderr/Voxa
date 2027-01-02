import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { HearButton } from '@/components/practice/HearButton';
import { PhraseActions, type PhraseTools } from '@/components/practice/PhraseActions';
import { GlassPanel } from '@/components/ui/GlassPanel';
import { VoxaButton } from '@/components/ui/VoxaButton';
import { VoxaText } from '@/components/ui/VoxaText';
import type { Guide } from '@/constants/guides';
import { spacing } from '@/constants/theme';
import { openScenarioPractice } from '@/lib/ai/openPractice';
import { t } from '@/lib/i18n/core';
import { usePhrasebook } from '@/lib/phrases/usePhrasebook';
import type { PhrasePlayback } from '@/lib/tts/usePhrasePlayback';

type Props = { guide: Guide; playback: PhrasePlayback; showRoman: boolean; tools: PhraseTools };

/** Recall each sentence from its meaning, keep them for review, then use them in a conversation. */
export function GuideRecall({ guide, playback, showRoman, tools }: Props) {
  const [open, setOpen] = useState<string[]>([]);
  const { isSaved, saveAll } = usePhrasebook();
  const allSaved = guide.examples.every(({ text }) => isSaved(tools.path, text));
  const english = guide.language === 'english_business';

  return (
    <View style={styles.list}>
      <VoxaText variant="body">
        {english
          ? t('Read each situation and say your own line aloud. Then compare it with one good way to say it.')
          : t('Read each meaning and say it aloud before you look. Trying first is what makes it stick.')}
      </VoxaText>
      {guide.examples.map(({ means, roman, text }) =>
        open.includes(text) ? (
          <GlassPanel key={text} tone="lavender" style={styles.card}>
            <VoxaText variant="caption">{means}</VoxaText>
            <VoxaText variant="lead" style={styles.answer}>
              {text}
            </VoxaText>
            {showRoman && roman ? <VoxaText variant="body">{roman}</VoxaText> : null}
            <HearButton text={text} playback={playback} />
            <PhraseActions kind="phrase" correction={{ original: '', improved: text, explanation: '', meaning: means }} tools={tools} />
          </GlassPanel>
        ) : (
          <GlassPanel key={text} style={styles.card}>
            <VoxaText variant="lead">{means}</VoxaText>
            <VoxaButton
              title={t('Show the answer')}
              accessibilityLabel={`${t('Show the answer')}: ${means}`}
              variant="ghost"
              onPress={() => setOpen((list) => [...list, text])}
            />
          </GlassPanel>
        ),
      )}
      {playback.error ? <VoxaText variant="muted">{playback.error}</VoxaText> : null}

      <VoxaButton
        title={allSaved ? t('Saved for review') : t('Save all for review')}
        variant="ghost"
        disabled={allSaved}
        onPress={() => void saveAll(guide.examples.map(({ means, text }) => ({ kind: 'phrase', path: tools.path, text, meaning: means })))}
      />
      <VoxaText variant="caption">{t('Saved phrases come back on Home after a day, then less and less often.')}</VoxaText>

      <GlassPanel style={styles.card}>
        <VoxaText variant="title">{t('Use it in a conversation')}</VoxaText>
        <VoxaText variant="body">{guide.mission}</VoxaText>
        <VoxaButton
          title={t('Start practice')}
          onPress={() => openScenarioPractice(guide.scenarioId, guide.language, { focus: guide.title, mission: guide.mission })}
        />
      </GlassPanel>
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: spacing.md,
  },
  card: {
    gap: spacing.sm,
  },
  answer: {
    fontWeight: '700',
  },
});
