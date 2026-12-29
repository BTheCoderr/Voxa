import { StyleSheet, View } from 'react-native';

import { GlassPanel } from '@/components/ui/GlassPanel';
import { VoiceWave } from '@/components/ui/VoiceWave';
import { VoxaButton } from '@/components/ui/VoxaButton';
import { VoxaText } from '@/components/ui/VoxaText';
import type { Scenario } from '@/constants/scenarios';
import { plumPalette, radii, spacing } from '@/constants/theme';
import type { PersonalizedMission } from '@/lib/practice/coachPlan';

type Props = {
  scenario: Scenario;
  languageLabel: string;
  streak: number;
  completedToday: boolean;
  personalizedMission?: PersonalizedMission | null;
  onStart: () => void;
};

export function DailyCoachCard({
  scenario,
  languageLabel,
  streak,
  completedToday,
  personalizedMission,
  onStart,
}: Props) {
  return (
    <GlassPanel tone="plum" style={styles.shell}>
      <VoiceWave style={styles.wave} />
      <View style={styles.topRow}>
        <View style={styles.heading}>
          <VoxaText variant="caption" style={styles.overline}>
            {personalizedMission ? 'Coach recommendation' : 'Today’s practice'}
          </VoxaText>
          <VoxaText variant="title">
            {personalizedMission
              ? personalizedMission.title
              : completedToday
                ? 'Keep the momentum going'
                : scenario.title}
          </VoxaText>
        </View>

        <View style={styles.pill}>
          <VoxaText variant="caption" style={styles.statusText}>
            {personalizedMission ? 'Personalized' : completedToday ? 'Done today' : `${scenario.durationMin} min`}
          </VoxaText>
        </View>
      </View>

      <VoxaText variant="body" style={styles.body}>
        {personalizedMission
          ? personalizedMission.instruction
          : completedToday
            ? `You already practiced today. A second round can reinforce ${scenario.focus.toLowerCase()}.`
            : scenario.mission}
      </VoxaText>

      <View style={styles.metaRow}>
        <View style={styles.pill}>
          <VoxaText variant="caption">{languageLabel}</VoxaText>
        </View>
        <View style={styles.pill}>
          <VoxaText variant="caption">{personalizedMission?.focus ?? scenario.focus}</VoxaText>
        </View>
        {streak > 0 ? (
          <View style={styles.pill}>
            <VoxaText variant="caption">{streak} day streak</VoxaText>
          </View>
        ) : null}
      </View>

      <VoxaButton
        title={completedToday && !personalizedMission ? 'Practice again' : 'Start practice'}
        onPress={onStart}
        containerStyle={styles.cta}
      />
    </GlassPanel>
  );
}

const styles = StyleSheet.create({
  shell: {
    marginTop: spacing.lg,
    padding: spacing.lg,
  },
  wave: {
    alignSelf: 'center',
    width: '112%',
    marginTop: -spacing.xs,
    marginBottom: spacing.xs,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  heading: {
    flex: 1,
  },
  overline: {
    color: plumPalette.accent,
    fontWeight: '700',
    marginBottom: 2,
  },
  body: {
    marginTop: spacing.sm,
  },
  pill: {
    borderRadius: radii.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: plumPalette.line,
  },
  statusText: {
    color: plumPalette.textPrimary,
    fontWeight: '700',
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.md,
  },
  cta: {
    marginTop: spacing.lg,
  },
});
