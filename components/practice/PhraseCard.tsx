import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, View } from 'react-native';

import { HearButton } from '@/components/practice/HearButton';
import { PhraseActions, type PhraseTools } from '@/components/practice/PhraseActions';
import { GlassPanel } from '@/components/ui/GlassPanel';
import { VoxaText } from '@/components/ui/VoxaText';
import { brand, palette, radii, spacing } from '@/constants/theme';
import type { ChatCoachCorrection } from '@/lib/ai/providers/types';
import { directionStyle } from '@/lib/text/direction';
import { highlightChange } from '@/lib/practice/phraseDiff';
import type { PhrasePlayback } from '@/lib/tts/usePhrasePlayback';
import { t } from '@/lib/i18n/core';

type Props = {
  correction: ChatCoachCorrection;
  playback?: PhrasePlayback;
  tools?: PhraseTools;
};

/** What the learner said, a better version with only the change marked, and why. */
export function PhraseCard({ correction, playback, tools }: Props) {
  const { original, improved, explanation, meaning } = correction;

  return (
    <View style={styles.wrap}>
      {original ? (
        <>
          <VoxaText variant="caption" style={styles.label}>{t('You said')}</VoxaText>
          <GlassPanel style={styles.phrase}>
            <VoxaText variant="lead" style={directionStyle(original, true)}>{original}</VoxaText>
          </GlassPanel>
        </>
      ) : null}

      {improved ? (
        <>
          <VoxaText variant="caption" style={styles.label}>{t('Try saying')}</VoxaText>
          <GlassPanel tone="lavender" style={styles.phrase}>
            <VoxaText variant="lead" style={[styles.improved, directionStyle(improved, true)]}>
              {highlightChange(original ?? '', improved).map((segment, index) => (
                <VoxaText
                  key={index}
                  variant="lead"
                  style={[styles.improved, segment.changed && styles.changed, directionStyle(improved, true)]}>
                  {segment.text}
                </VoxaText>
              ))}
            </VoxaText>
            {meaning ? <VoxaText variant="caption">{meaning}</VoxaText> : null}
          </GlassPanel>
        </>
      ) : null}

      {explanation ? (
        <View style={styles.reason}>
          <Ionicons name="bulb-outline" size={22} color={palette.textPrimary} />
          <VoxaText variant="body" style={styles.reasonText}>
            {explanation}
          </VoxaText>
        </View>
      ) : null}

      {improved && playback ? <HearButton text={improved} playback={playback} /> : null}
      {improved && tools ? <PhraseActions correction={correction} tools={tools} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.xs,
  },
  label: {
    color: palette.textPrimary,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginTop: spacing.xs,
  },
  phrase: {
    borderRadius: radii.md,
    paddingVertical: spacing.sm,
  },
  improved: {
    color: palette.onSelected,
    fontWeight: '700',
  },
  changed: {
    color: brand.ivory,
    backgroundColor: brand.grape,
  },
  reason: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingTop: spacing.xs,
  },
  reasonText: {
    flex: 1,
  },
});
