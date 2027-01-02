import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { GlassPanel } from '@/components/ui/GlassPanel';
import { VoxaButton } from '@/components/ui/VoxaButton';
import { VoxaText } from '@/components/ui/VoxaText';
import type { Guide } from '@/constants/guides';
import { palette, spacing } from '@/constants/theme';
import { t } from '@/lib/i18n/core';

type Props = {
  guide: Guide;
  reading: (text: string) => string | undefined;
  /** Every question has been answered right, on the first try or a later one. */
  onPassed: () => void;
  onContinue: () => void;
};

/** A few questions on new sentences. Each answer is explained, and missed ones can be tried again. */
export function GuideCheck({ guide, reading, onPassed, onContinue }: Props) {
  const [picked, setPicked] = useState<Record<number, number>>({});
  const isRight = (index: number) => picked[index] === guide.check[index]!.answer;
  const missed = guide.check.filter((_, index) => index in picked && !isRight(index)).length;
  const answered = Object.keys(picked).length === guide.check.length;

  const pick = (question: number, option: number) => {
    const next = { ...picked, [question]: option };
    setPicked(next);
    if (guide.check.every(({ answer }, index) => next[index] === answer)) onPassed();
  };

  return (
    <View style={styles.list}>
      {guide.check.map((question, index) => {
        const choice = picked[index];
        const open = choice === undefined;
        return (
          <GlassPanel key={question.ask} style={styles.card}>
            <VoxaText variant="lead" accessibilityRole="header">
              {question.ask}
            </VoxaText>
            <Reading text={reading(question.ask)} />
            {question.options.map((option, position) => {
              const right = !open && position === question.answer;
              const wrong = choice === position && !right;
              const state = right ? t('Right answer') : wrong ? t('Your answer') : '';
              return (
                <Pressable
                  key={option}
                  accessibilityRole="button"
                  accessibilityLabel={[option, state].filter(Boolean).join(', ')}
                  accessibilityState={{ disabled: !open, selected: choice === position }}
                  disabled={!open}
                  onPress={() => pick(index, position)}
                  style={({ pressed }) => [styles.option, right && styles.right, pressed && styles.pressed]}>
                  <View style={styles.optionText}>
                    <VoxaText variant="body" style={right ? styles.rightText : styles.optionLabel}>
                      {option}
                    </VoxaText>
                    <Reading text={reading(option)} style={right && styles.rightText} />
                  </View>
                  {right ? <Ionicons name="checkmark" size={22} color={palette.onSelected} /> : null}
                  {wrong ? <Ionicons name="close" size={22} color={palette.textPrimary} /> : null}
                </Pressable>
              );
            })}
            {open ? null : (
              <View accessibilityLiveRegion="polite">
                <VoxaText variant="body" style={styles.verdict}>
                  {isRight(index) ? t('That’s right.') : t('Not this time.')}
                </VoxaText>
                <VoxaText variant="body">{question.why}</VoxaText>
                <Reading text={reading(question.why)} />
              </View>
            )}
          </GlassPanel>
        );
      })}

      {answered && missed > 0 ? (
        <VoxaButton
          title={t('Try the missed ones again')}
          onPress={() => setPicked(Object.fromEntries(Object.entries(picked).filter(([index]) => isRight(Number(index)))))}
        />
      ) : null}
      {answered && missed === 0 ? (
        <>
          <VoxaText variant="body">{t('You’ve got the idea. Now say it without looking.')}</VoxaText>
          <VoxaButton title={t('Go to Say it')} onPress={onContinue} />
        </>
      ) : null}
    </View>
  );
}

export function Reading({ text, style }: { text: string | undefined; style?: React.ComponentProps<typeof VoxaText>['style'] }) {
  return text ? (
    <VoxaText variant="caption" style={style}>
      {text}
    </VoxaText>
  ) : null;
}

const styles = StyleSheet.create({
  list: {
    gap: spacing.md,
  },
  card: {
    gap: spacing.sm,
  },
  option: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: palette.controlLine,
    backgroundColor: palette.fill,
  },
  optionText: {
    flex: 1,
  },
  optionLabel: {
    color: palette.textPrimary,
  },
  right: {
    borderColor: palette.selected,
    backgroundColor: palette.selected,
  },
  rightText: {
    color: palette.onSelected,
    fontWeight: '700',
  },
  verdict: {
    color: palette.textPrimary,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.6,
  },
});
