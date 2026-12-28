import { ScrollView, StyleSheet, View } from 'react-native';

import { VoxaText } from '@/components/ui/VoxaText';
import { radii, spacing } from '@/constants/theme';
import type { TranscriptMessage } from '@/lib/realtime/voiceSessionTypes';
import { useThemeSurface } from '@/lib/ui/surfaces';

type Props = {
  messages: TranscriptMessage[];
};

export function LiveTranscriptList({ messages }: Props) {
  const surface = useThemeSurface();

  if (messages.length === 0) {
    return (
      <View style={styles.empty}>
        <VoxaText variant="muted" style={styles.emptyText}>
          Transcript will appear as you speak and as Voxa responds.
        </VoxaText>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.inner}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled">
      {[...messages].reverse().map((m) => (
        <View
          key={m.id}
          style={[
            styles.bubble,
            m.role === 'user'
              ? {
                  alignSelf: 'flex-end',
                  backgroundColor: surface.bubbleUserBg,
                  borderColor: surface.bubbleUserBorder,
                }
              : {
                  alignSelf: 'flex-start',
                  backgroundColor: surface.bubbleAssistantBg,
                  borderColor: surface.bubbleAssistantBorder,
                },
          ]}>
          <VoxaText variant="caption" style={styles.label}>
            {m.role === 'user' ? 'You' : 'Voxa'}
          </VoxaText>
          <VoxaText variant="body">
            {m.text}
            {m.partial ? '…' : ''}
          </VoxaText>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    maxHeight: 220,
  },
  inner: {
    gap: spacing.sm,
    paddingBottom: spacing.sm,
  },
  empty: {
    minHeight: 80,
    justifyContent: 'center',
  },
  emptyText: {
    textAlign: 'center',
  },
  bubble: {
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    maxWidth: '92%',
    borderWidth: StyleSheet.hairlineWidth,
  },
  label: {
    marginBottom: 4,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
});