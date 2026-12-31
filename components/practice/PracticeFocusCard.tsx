import { StyleSheet } from 'react-native';

import { GlassPanel } from '@/components/ui/GlassPanel';
import { VoxaText } from '@/components/ui/VoxaText';
import { palette, radii, spacing } from '@/constants/theme';
import { t } from '@/lib/i18n/core';

type Props = {
  focus?: string | null;
  mission?: string | null;
};

export function PracticeFocusCard({ focus, mission }: Props) {
  const cleanFocus = focus?.trim();
  const cleanMission = mission?.trim();

  if (!cleanFocus && !cleanMission) return null;

  return (
    <GlassPanel tone="lavender" style={styles.card}>
      <VoxaText variant="caption" style={styles.overline}>{t('Coach focus')}</VoxaText>
      {cleanFocus ? (
        <VoxaText variant="lead" style={styles.focus}>
          {t(cleanFocus)}
        </VoxaText>
      ) : null}
      {cleanMission ? (
        <VoxaText variant="muted" style={cleanFocus ? styles.mission : undefined}>
          {t(cleanMission)}
        </VoxaText>
      ) : null}
    </GlassPanel>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.lg,
  },
  overline: {
    color: palette.selectedAccent,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: spacing.xs,
  },
  focus: {
    color: palette.onSelected,
    fontWeight: '700',
  },
  mission: {
    marginTop: spacing.xs,
  },
});
