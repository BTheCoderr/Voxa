import { View } from 'react-native';

import { GlassPanel } from '@/components/ui/GlassPanel';
import { VoxaText } from '@/components/ui/VoxaText';
import { spacing } from '@/constants/theme';

/** The learner's own line before and after trying it again. */
export function BeforeAndNow({ before, now }: { before: string; now: string }) {
  return (
    <GlassPanel>
      <View style={{ gap: spacing.xs }}>
        <VoxaText variant="caption">Before</VoxaText>
        <VoxaText variant="body">{before}</VoxaText>
        <VoxaText variant="caption">Now</VoxaText>
        <VoxaText variant="lead">{now}</VoxaText>
      </View>
    </GlassPanel>
  );
}
