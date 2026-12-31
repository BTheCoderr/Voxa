import { StyleSheet, View } from 'react-native';

import { VoxaText } from '@/components/ui/VoxaText';
import { spacing } from '@/constants/theme';
import { t } from '@/lib/i18n/core';

/** Compact product-safety note for primary practice surfaces. */
export function BetaDisclaimer({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return (
      <VoxaText variant="caption" style={styles.compact}>{t('AI practice can be imperfect · Voxa is not a certified language test')}</VoxaText>
    );
  }

  return (
    <View style={styles.block}>
      <VoxaText variant="caption" style={styles.line}>{t('AI responses and corrections may be imperfect. Use Voxa to practice, experiment, and build speaking confidence.')}</VoxaText>
      <VoxaText variant="caption" style={styles.line}>{t('Voxa is not a certified language test and does not replace a qualified teacher when you need formal instruction.')}</VoxaText>
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  line: {
    lineHeight: 18,
  },
  compact: {
    marginTop: spacing.lg,
    lineHeight: 16,
  },
});
