import { useRef, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { TextLink } from '@/components/ui/TextLink';
import { VoxaButton } from '@/components/ui/VoxaButton';
import { VoxaText } from '@/components/ui/VoxaText';
import { palette, spacing } from '@/constants/theme';
import { COACH_MESSAGE_CHARS } from '@/lib/ai/coachPayload';
import { useDictation } from '@/lib/speech/useDictation';
import { directionStyle } from '@/lib/text/direction';
import { t, tn } from '@/lib/i18n/core';

type Props = {
  value: string;
  onChange: (text: string) => void;
  onSend: () => void;
  busy: boolean;
  locale: string | null;
  pauseSeconds: number | null;
  /** The line being tried again, shown above the text box. */
  retrying?: string;
  onCancelRetry: () => void;
};

/** Type a line, or say it. Spoken words land in the text box, so they can be changed before sending. */
export function PracticeComposer({
  value,
  onChange,
  onSend,
  busy,
  locale,
  pauseSeconds,
  retrying,
  onCancelRetry,
}: Props) {
  const [spoken, setSpoken] = useState(false);
  /** What was typed before speaking, so recording again replaces only the spoken part. */
  const typed = useRef('');
  const dictation = useDictation({
    locale,
    pauseSeconds,
    onDone: (text) => {
      setSpoken(true);
      onChange([typed.current, text].filter(Boolean).join(' ').slice(0, COACH_MESSAGE_CHARS));
    },
  });

  const record = (again: boolean) => {
    if (!again) typed.current = value.trim();
    void dictation.start();
  };

  if (dictation.listening) {
    return (
      <View style={styles.listening}>
        <VoxaText variant="lead" accessibilityLiveRegion="polite">
          {dictation.heard || t('Listening… say your line.')}
        </VoxaText>
        <VoxaText variant="caption">
          {pauseSeconds === null
            ? t('Tap Done when you finish.')
            : tn(
                pauseSeconds,
                'Stops after {count} quiet second, or tap Done. You can change this in Coach settings.',
                'Stops after {count} quiet seconds, or tap Done. You can change this in Coach settings.',
              )}
        </VoxaText>
        <View style={styles.row}>
          <VoxaButton title={t('Done')} onPress={dictation.finish} containerStyle={styles.grow} />
          <VoxaButton title={t('Cancel')} variant="ghost" onPress={dictation.cancel} />
        </View>
      </View>
    );
  }

  const review = spoken && value.trim();
  return (
    <View style={styles.wrap}>
      {retrying ? (
        <View style={styles.row}>
          <VoxaText variant="caption" style={styles.grow}>{t('Say it another way. Before: {retrying}', { retrying })}</VoxaText>
          <TextLink label={t('Skip')} accessibilityLabel={t('Skip trying this line again')} onPress={onCancelRetry} />
        </View>
      ) : null}
      <View style={styles.composer}>
        <TextInput
          accessibilityLabel={t('Your line')}
          value={value}
          onChangeText={(text) => {
            if (!text) setSpoken(false);
            onChange(text);
          }}
          maxLength={COACH_MESSAGE_CHARS}
          placeholder={t('Type or dictate your line…')}
          placeholderTextColor={palette.textMuted}
          multiline
          style={[styles.input, directionStyle(value, true)]}
          editable={!busy}
        />
        <VoxaButton
          title={t('Send')}
          disabled={busy || !value.trim()}
          onPress={() => {
            setSpoken(false);
            onSend();
          }}
        />
      </View>
      {dictation.available ? (
        <View style={styles.tools}>
          <TextLink
            icon="mic-outline"
            label={review ? t('Record again') : t('Speak your line')}
            disabled={busy}
            onPress={() => record(Boolean(review))}
          />
          {review ? (
            <VoxaText variant="caption" style={styles.grow}>{t('Check the words first. Phones can mishear.')}</VoxaText>
          ) : null}
        </View>
      ) : null}
      {dictation.error ? <VoxaText variant="caption">{dictation.error}</VoxaText> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.xs,
  },
  listening: {
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  tools: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  grow: {
    flex: 1,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
  },
  input: {
    flex: 1,
    minHeight: 56,
    maxHeight: 120,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: palette.controlLine,
    backgroundColor: palette.fill,
    color: palette.textPrimary,
    fontSize: 16,
  },
});
