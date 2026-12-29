import { StyleSheet, View } from 'react-native';

import { Waveform } from '@/components/practice/Waveform';
import { VoxaButton } from '@/components/ui/VoxaButton';
import { VoxaText } from '@/components/ui/VoxaText';
import { colors, radii, spacing } from '@/constants/theme';

type Props = {
  title: string;
  meta: string;
  actionLabel?: string;
  onStart: () => void;
};

export function PracticeCard({ title, meta, actionLabel = 'Start practice', onStart }: Props) {
  return (
    <View style={styles.card}>
      <Waveform />
      <VoxaText variant="title" tone="onDark">
        {title}
      </VoxaText>
      <VoxaText variant="body" style={styles.meta}>
        {meta}
      </VoxaText>
      <VoxaButton title={actionLabel} onPress={onStart} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.plum,
    borderRadius: radii.lg,
    padding: spacing.xl,
    gap: spacing.md,
  },
  meta: {
    color: colors.lavender,
  },
});
