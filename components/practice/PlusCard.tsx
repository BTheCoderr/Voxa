import { router } from 'expo-router';
import { StyleSheet } from 'react-native';

import { GlassPanel } from '@/components/ui/GlassPanel';
import { VoxaButton } from '@/components/ui/VoxaButton';
import { VoxaText } from '@/components/ui/VoxaText';
import { spacing } from '@/constants/theme';
import { PLUS_DAILY } from '@/lib/purchases/plans';
import { usePaywall, usePlus } from '@/lib/purchases/revenuecat';
import { t } from '@/lib/i18n/core';

/** A quiet way to the Plus screen. Renders nothing for members, or when there is nothing to buy. */
export function PlusCard({ placement }: { placement: 'free_practice_used' | 'recap' }) {
  const plus = usePlus();
  const paywall = usePaywall();
  if (plus || !paywall) return null;

  return (
    <GlassPanel tone="lavender" style={styles.card}>
      <VoxaText variant="body">
        {placement === 'free_practice_used'
          ? t('Keep practicing with Voxa Plus, with up to {coachReplies} coach replies a day.', { coachReplies: PLUS_DAILY.coachReplies })
          : t('Want to keep practicing with your coach? See Voxa Plus.')}
      </VoxaText>
      <VoxaButton
        title={t('See Voxa Plus')}
        variant={placement === 'free_practice_used' ? 'primary' : 'ghost'}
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
