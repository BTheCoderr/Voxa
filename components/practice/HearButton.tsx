import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet } from 'react-native';

import { useSurfaceColors } from '@/components/ui/surfaceTone';
import { VoxaText } from '@/components/ui/VoxaText';
import { spacing } from '@/constants/theme';
import type { PhrasePlayback } from '@/lib/tts/usePhrasePlayback';
import { t } from '@/lib/i18n/core';

type Props = {
  text: string;
  playback: PhrasePlayback;
  label?: string;
};

/** Replays a phrase aloud. Renders nothing when voice playback is unavailable. */
export function HearButton({ text, playback, label = t('Hear it') }: Props) {
  const colors = useSurfaceColors();
  if (!playback.available) return null;

  const busy = playback.busyText === text;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${text}`}
      accessibilityState={{ busy, disabled: playback.busyText !== null }}
      disabled={playback.busyText !== null}
      onPress={() => void playback.play(text)}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <Ionicons name="volume-high-outline" size={24} color={colors.textPrimary} />
      <VoxaText variant="body" style={{ color: colors.textPrimary }}>
        {busy ? t('Loading…') : label}
      </VoxaText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    alignSelf: 'flex-start',
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  pressed: {
    opacity: 0.6,
  },
});
