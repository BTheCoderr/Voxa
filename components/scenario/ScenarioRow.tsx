import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, View } from 'react-native';

import { scenarioIcon } from '@/components/scenario/scenarioIcons';
import { VoxaText } from '@/components/ui/VoxaText';
import type { Scenario } from '@/constants/scenarios';
import { palette, spacing } from '@/constants/theme';

type Props = {
  scenario: Scenario;
  onPress: () => void;
};

export function ScenarioRow({ scenario, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${scenario.title}, ${scenario.durationMin} minutes, ${scenario.difficulty}`}
      accessibilityHint={scenario.subtitle}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <Ionicons name={scenarioIcon(scenario.id)} size={26} color={palette.textPrimary} />
      <View style={styles.copy}>
        <VoxaText variant="lead" style={styles.title}>
          {scenario.title}
        </VoxaText>
        <VoxaText variant="caption">{scenario.subtitle}</VoxaText>
        <VoxaText variant="caption" style={styles.meta}>
          {scenario.durationMin} min · {scenario.difficulty}
        </VoxaText>
      </View>
      <Ionicons name="chevron-forward" size={20} color={palette.textPrimary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: palette.line,
  },
  pressed: {
    opacity: 0.6,
  },
  copy: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontWeight: '700',
  },
  meta: {
    color: palette.accent,
    fontWeight: '600',
  },
});
