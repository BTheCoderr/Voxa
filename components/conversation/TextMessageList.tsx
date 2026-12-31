import type { ComponentRef, ReactNode, RefObject } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { HearButton } from '@/components/practice/HearButton';
import { TextLink } from '@/components/ui/TextLink';
import { TranslationHelp } from '@/components/practice/TranslationHelp';
import { VoxaText } from '@/components/ui/VoxaText';
import { COACHING_LANGUAGES, type LanguageCode } from '@/constants/languages';
import { palette, radii, spacing } from '@/constants/theme';
import type { PhrasePlayback } from '@/lib/tts/usePhrasePlayback';
import { t } from '@/lib/i18n/core';

export type TextChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  /** What the line means, and the language that is written in. */
  translation?: string;
  translationLanguage?: LanguageCode;
  /** How the line is read, in Latin letters. */
  romanized?: string;
};

type Props = {
  messages: TextChatMessage[];
  listRef?: RefObject<ComponentRef<typeof ScrollView> | null>;
  footer?: ReactNode;
  playback?: PhrasePlayback;
  /** Opens a word-by-word explanation of one of the coach's lines. */
  onBreakDown?: (text: string) => void;
};

export function TextMessageList({ messages, listRef, footer, playback, onBreakDown }: Props) {
  if (messages.length === 0 && !footer) return null;

  return (
    <ScrollView
      ref={listRef}
      style={styles.list}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator
      nestedScrollEnabled>
      {messages.map((m) => (
        <View
          key={m.id}
          style={[styles.bubble, m.role === 'user' ? styles.userBubble : styles.assistantBubble]}>
          <VoxaText variant="caption" style={[styles.role, m.role === 'user' && styles.onSelected]}>
            {m.role === 'user' ? t('You') : t('Voxa')}
          </VoxaText>
          <VoxaText variant="body" style={[styles.text, m.role === 'user' && styles.onSelected]}>
            {m.text}
          </VoxaText>
          <TranslationHelp
            translation={m.translation}
            language={t(COACHING_LANGUAGES.find(({ code }) => code === m.translationLanguage)?.label ?? 'English')}
            romanized={m.romanized}
          />
          {m.role === 'assistant' && (playback?.available || onBreakDown) ? (
            <View style={styles.actions}>
              {playback ? <HearButton text={m.text} playback={playback} /> : null}
              {onBreakDown ? <TextLink label={t('Break it down')} onPress={() => onBreakDown(m.text)} /> : null}
            </View>
          ) : null}
        </View>
      ))}
      {footer ? <View style={styles.footer}>{footer}</View> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  list: {
    flex: 1,
    minHeight: 0,
  },
  content: {
    flexGrow: 1,
    gap: spacing.sm,
    paddingVertical: spacing.xs,
    paddingBottom: spacing.md,
  },
  footer: {
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  bubble: {
    borderRadius: radii.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderWidth: StyleSheet.hairlineWidth,
    flexShrink: 1,
  },
  userBubble: {
    alignSelf: 'flex-end',
    maxWidth: '88%',
    backgroundColor: palette.selected,
    borderColor: palette.selectedLine,
  },
  assistantBubble: {
    alignSelf: 'flex-start',
    maxWidth: '92%',
    backgroundColor: palette.fill,
    borderColor: palette.line,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: spacing.lg,
  },
  onSelected: {
    color: palette.onSelected,
  },
  role: {
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  text: {
    color: palette.textPrimary,
    flexShrink: 1,
  },
});
