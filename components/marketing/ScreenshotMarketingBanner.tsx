import { StyleSheet, View } from 'react-native';

import { GlassPanel } from '@/components/ui/GlassPanel';
import { VoiceWave } from '@/components/ui/VoiceWave';
import { VoxaText } from '@/components/ui/VoxaText';
import { spacing } from '@/constants/theme';

/** Optional hero only when `EXPO_PUBLIC_SCREENSHOT_MODE=1` — framing for App Store captures. */
export function ScreenshotMarketingBanner() {
  return (
    <GlassPanel style={styles.wrap}>
      <VoiceWave style={styles.wave} />
      <VoxaText variant="lead" style={styles.headline}>
        Your voice. Realistic scenarios.
      </VoxaText>
      <VoxaText variant="caption" style={styles.note}>
        Screenshot framing — enable with EXPO_PUBLIC_SCREENSHOT_MODE=1. Not a live session preview.
      </VoxaText>
    </GlassPanel>
  );
}

const styles = StyleSheet.create({
  wave: {
    width: '72%',
  },
  wrap: {
    marginBottom: spacing.lg,
    gap: spacing.sm,
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  headline: {
    textAlign: 'center',
  },
  note: {
    textAlign: 'center',
    lineHeight: 18,
  },
});
