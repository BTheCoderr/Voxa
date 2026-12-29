import { router } from 'expo-router';
import { StyleSheet } from 'react-native';

import { GlassPanel } from '@/components/ui/GlassPanel';
import { VoxaButton } from '@/components/ui/VoxaButton';
import { VoxaText } from '@/components/ui/VoxaText';
import { spacing } from '@/constants/theme';
import { DAILY_LIMITS } from '@/lib/purchases/plans';
import { usePaywall, usePlus } from '@/lib/purchases/revenuecat';

/** A quiet way to the Plus screen. Renders nothing for members, or when there is nothing to buy. */
export function PlusCard({ placement }: { placement: 'daily_limit' | 'recap' }) {
  const plus = usePlus();
  const paywall = usePaywall();
  if (plus || !paywall) return null;

  return (
    <GlassPanel tone="lavender" style={styles.card}>
      <VoxaText variant="body">
        {placement === 'daily_limit'
          ? `Want to keep going today? Voxa Plus gives you ${DAILY_LIMITS.plus.coachReplies} coach replies a day.`
          : 'Want more practice each day? See what Voxa Plus adds.'}
      </VoxaText>
      <VoxaButton
        title="See Voxa Plus"
        variant={placement === 'daily_limit' ? 'primary' : 'ghost'}
        onPress={() => router.push({ pathname: '/(app)/plus', params: { placement } })}
      />
    </GlassPanel>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
});
