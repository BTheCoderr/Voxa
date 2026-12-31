import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { VoxaText } from '@/components/ui/VoxaText';
import { palette, spacing } from '@/constants/theme';
import { trackEvent } from '@/lib/analytics/track';

type Props = {
  english: string;
  /** How a Mandarin line is read. */
  pinyin?: string;
};

/** Hidden until someone asks, so they can try to understand the line first. */
export function EnglishHelp({ english, pinyin }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => {
          if (!open) trackEvent('english_help_shown', { pinyin: Boolean(pinyin) });
          setOpen(!open);
        }}
        style={({ pressed }) => [styles.toggle, pressed && styles.pressed]}>
        <VoxaText variant="caption" style={styles.label}>
          {open ? 'Hide English' : 'Show in English'}
        </VoxaText>
      </Pressable>
      {open ? (
        <View style={styles.help} accessibilityLiveRegion="polite">
          {pinyin ? <VoxaText variant="body">{pinyin}</VoxaText> : null}
          <VoxaText variant="muted">{english}</VoxaText>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  toggle: {
    minHeight: 44,
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  pressed: {
    opacity: 0.6,
  },
  label: {
    color: palette.accent,
    fontWeight: '700',
  },
  help: {
    gap: spacing.xs,
  },
});
