import { StyleSheet } from 'react-native';

import { GlassPanel } from '@/components/ui/GlassPanel';
import { VoxaText } from '@/components/ui/VoxaText';
import { spacing } from '@/constants/theme';
import { useThemeSurface } from '@/lib/ui/surfaces';

type Props = {
  focus?: string | null;
  mission?: string | null;
};

export function PracticeFocusCard({ focus, mission }: Props) {
  const surface = useThemeSurface();
  const cleanFocus = focus?.trim();
  const cleanMission = mission?.trim();

  if (!cleanFocus && !cleanMission) return null;

  return (
    <GlassPanel style={styles.card}>
      <VoxaText variant="caption" style={[styles.overline, { color: surface.accent }]}>
        Coach focus
      </VoxaText>
      {cleanFocus ? (
        <VoxaText variant="lead" style={styles.focus}>
          {cleanFocus}
        </VoxaText>
      ) : null}
      {cleanMission ? (
        <VoxaText variant="muted" style={cleanFocus ? styles.mission : undefined}>
          {cleanMission}
        </VoxaText>
      ) : null}
    </GlassPanel>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.xs,
  },
  overline: {
    textTransform: 'uppercase',
    letterSpacing: 1,
    fontWeight: '700',
  },
  focus: {
    fontWeight: '700',
  },
  mission: {
    marginTop: spacing.xs,
  },
});