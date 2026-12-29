import { StyleSheet, View } from 'react-native';

import { GlassPanel } from '@/components/ui/GlassPanel';
import { VoxaButton } from '@/components/ui/VoxaButton';
import { VoxaText } from '@/components/ui/VoxaText';
import { colors, radii, spacing } from '@/constants/theme';
import type { ChatCoachCorrection, SessionCoachReview } from '@/lib/ai/providers/types';
import { useThemeSurface } from '@/lib/ui/surfaces';

type Props = {
  review: SessionCoachReview;
  correction?: ChatCoachCorrection | null;
  durationLabel: string;
  xpEarned: number;
  onPracticeNext: () => void;
  onHistory: () => void;
  onDone: () => void;
};

export function CoachRecap({
  review,
  correction,
  durationLabel,
  xpEarned,
  onPracticeNext,
  onHistory,
  onDone,
}: Props) {
  const surface = useThemeSurface();

  return (
    <GlassPanel style={styles.panel}>
      <VoxaText variant="caption" style={[styles.overline, { color: surface.accent }]}>
        Coach recap
      </VoxaText>
      <VoxaText variant="title">{review.headline}</VoxaText>

      <View style={styles.coachGrid}>
        <CoachPoint label="What worked" body={review.strength} accent={surface.accent} />
        <CoachPoint label="Work on next" body={review.focus} accent={surface.accent} />
      </View>

      {correction?.improved ? (
        <View
          style={[
            styles.correction,
            { backgroundColor: surface.correctionBg, borderColor: surface.correctionBorder },
          ]}>
          <VoxaText variant="caption" style={[styles.pointLabel, { color: surface.accent }]}>
            Keep this phrase
          </VoxaText>
          {correction.original ? (
            <VoxaText variant="muted" style={styles.original}>
              {correction.original}
            </VoxaText>
          ) : null}
          <VoxaText variant="body" style={styles.improved}>
            {correction.improved}
          </VoxaText>
          {correction.explanation ? <VoxaText variant="caption">{correction.explanation}</VoxaText> : null}
        </View>
      ) : null}

      <View
        style={[
          styles.nextMission,
          { backgroundColor: surface.pillBg, borderColor: surface.pillBorder },
        ]}>
        <View style={[styles.nextBadge, { backgroundColor: surface.pillBg, borderColor: surface.pillBorder }]}>
          <VoxaText variant="caption" style={[styles.nextBadgeText, { color: surface.accent }]}>
            Next mission
          </VoxaText>
        </View>
        <VoxaText variant="lead" style={styles.nextCopy}>
          {review.nextMission}
        </VoxaText>
      </View>

      <View style={styles.stats}>
        <VoxaText variant="caption">{durationLabel}</VoxaText>
        <View style={styles.dot} />
        <VoxaText variant="caption">+{xpEarned} XP</VoxaText>
      </View>

      <VoxaButton title="Practice this next" onPress={onPracticeNext} containerStyle={styles.primary} />
      <View style={styles.buttonRow}>
        <VoxaButton title="History" variant="ghost" onPress={onHistory} containerStyle={styles.flex} />
        <VoxaButton title="Done" variant="subtle" onPress={onDone} containerStyle={styles.flex} />
      </View>
    </GlassPanel>
  );
}

function CoachPoint({
  label,
  body,
  accent,
}: {
  label: string;
  body: string;
  accent: string;
}) {
  return (
    <View style={styles.point}>
      <VoxaText variant="caption" style={[styles.pointLabel, { color: accent }]}>
        {label}
      </VoxaText>
      <VoxaText variant="body">{body}</VoxaText>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    borderRadius: radii.xl,
    gap: spacing.xs,
  },
  overline: {
    textTransform: 'uppercase',
    letterSpacing: 1.3,
    fontWeight: '700',
  },
  coachGrid: {
    gap: spacing.md,
    marginTop: spacing.lg,
  },
  point: {
    gap: 3,
  },
  pointLabel: {
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  correction: {
    marginTop: spacing.lg,
    gap: 4,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  original: {
    textDecorationLine: 'line-through',
  },
  improved: {
    fontWeight: '700',
  },
  nextMission: {
    marginTop: spacing.lg,
    padding: spacing.md,
    borderRadius: radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    gap: spacing.sm,
  },
  nextBadge: {
    alignSelf: 'flex-start',
    borderRadius: radii.full,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderWidth: StyleSheet.hairlineWidth,
  },
  nextBadgeText: {
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  nextCopy: {
    fontWeight: '600',
  },
  stats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.line,
  },
  primary: {
    marginTop: spacing.lg,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  flex: {
    flex: 1,
  },
});