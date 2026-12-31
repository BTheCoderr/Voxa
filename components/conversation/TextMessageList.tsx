import type { ComponentRef, ReactNode, RefObject } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { EnglishHelp } from '@/components/practice/EnglishHelp';
import { VoxaText } from '@/components/ui/VoxaText';
import { palette, radii, spacing } from '@/constants/theme';

export type TextChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  /** What a Spanish or Mandarin line means. */
  english?: string;
  pinyin?: string;
};

type Props = {
  messages: TextChatMessage[];
  listRef?: RefObject<ComponentRef<typeof ScrollView> | null>;
  footer?: ReactNode;
};

export function TextMessageList({ messages, listRef, footer }: Props) {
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
            {m.role === 'user' ? 'You' : 'Voxa'}
          </VoxaText>
          <VoxaText variant="body" style={[styles.text, m.role === 'user' && styles.onSelected]}>
            {m.text}
          </VoxaText>
          {m.english ? <EnglishHelp english={m.english} pinyin={m.pinyin} /> : null}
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
