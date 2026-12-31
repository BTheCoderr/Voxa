import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';

import { GlassPanel } from '@/components/ui/GlassPanel';
import { VoxaButton } from '@/components/ui/VoxaButton';
import { VoxaText } from '@/components/ui/VoxaText';
import { spacing } from '@/constants/theme';
import { getRemindersEnabled, remindersSupported, setRemindersEnabled } from '@/lib/reminders/reminders';
import { t } from '@/lib/i18n/core';

/** After a finished practice: guests can save it, everyone else can ask for a reminder. */
export function NextStepCard({ guest }: { guest: boolean }) {
  const [offerReminder, setOfferReminder] = useState(false);

  useEffect(() => {
    if (!guest && remindersSupported) {
      void getRemindersEnabled().then((on) => setOfferReminder(!on));
    }
  }, [guest]);

  if (guest) {
    return (
      <GlassPanel style={styles.card}>
        <VoxaText variant="lead">{t('Keep this progress')}</VoxaText>
        <VoxaText variant="body">{t('Create a free account to save this practice and do more.')}</VoxaText>
        <VoxaButton
          title={t('Create account')}
          onPress={() => router.push({ pathname: '/(auth)/sign-in', params: { mode: 'sign_up' } })}
        />
      </GlassPanel>
    );
  }

  if (!offerReminder) return null;

  return (
    <GlassPanel style={styles.card}>
      <VoxaText variant="body">{t('Want a reminder tomorrow evening?')}</VoxaText>
      <VoxaButton
        title={t('Remind me')}
        variant="ghost"
        onPress={() => void setRemindersEnabled(true).then(() => setOfferReminder(false))}
      />
    </GlassPanel>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
});
