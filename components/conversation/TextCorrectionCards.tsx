import { StyleSheet, View } from 'react-native';

import { VoxaText } from '@/components/ui/VoxaText';
import { radii, spacing } from '@/constants/theme';
import type { ChatCoachCorrection } from '@/lib/ai/providers/types';
import { useThemeSurface } from '@/lib/ui/surfaces';

type Props = {
  items: ChatCoachCorrection[];
  encouragement?: string;
};

export function TextCorrectionCards({ items, encouragement }: Props) {
  const surface = useThemeSurface();

  if (items.length === 0 && !encouragement) return null;

  return (
    <View style={styles.wrap}>
      {encouragement ? (
        <VoxaText variant="body" style={[styles.encouragement, { color: surface.accent }]}>
          {encouragement}
        </VoxaText>
      ) : null}
      {items.length > 0 ? (
        <>
          <VoxaText variant="caption" style={styles.heading}>
            Gentle notes
          </VoxaText>
          {items.map((c, i) => (
            <View
              key={`${i}-${c.original.slice(0, 8)}`}
              style={[
                styles.card,
                {
                  backgroundColor: surface.correctionBg,
                  borderColor: surface.correctionBorder,
                },
              ]}>
              {c.original ? (
                <VoxaText variant="caption" style={styles.original}>
                  {c.original}
                </VoxaText>
              ) : null}
              {c.improved ? (
                <VoxaText variant="body" style={styles.improved}>
                  → {c.improved}
                </VoxaText>
              ) : null}
              {c.explanation ? (
                <VoxaText variant="caption">{c.explanation}</VoxaText>
              ) : null}
            </View>
          ))}
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.sm,
  },
  heading: {
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    fontWeight: '700',
  },
  encouragement: {
    fontStyle: 'italic',
  },
  card: {
    borderRadius: radii.md,
    padding: spacing.sm,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 4,
  },
  original: {
    textDecorationLine: 'line-through',
    opacity: 0.85,
  },
  improved: {
    fontWeight: '700',
  },
});