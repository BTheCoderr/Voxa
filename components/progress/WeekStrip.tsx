import { StyleSheet, View } from 'react-native';

import { VoxaText } from '@/components/ui/VoxaText';
import { colors, spacing } from '@/constants/theme';

const LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

type Props = {
  activeDays: boolean[];
};

export function WeekStrip({ activeDays }: Props) {
  return (
    <View style={styles.row}>
      {LABELS.map((label, index) => {
        const active = Boolean(activeDays[index]);
        const date = startOfWeekMonday();
        date.setDate(date.getDate() + index);
        const spoken = date.toLocaleDateString(undefined, {
          weekday: 'long',
          month: 'long',
          day: 'numeric',
        });
        return (
          <View
            key={`${label}-${index}`}
            accessible
            accessibilityLabel={`${spoken}${active ? ', practiced' : ''}`}
            style={styles.day}>
            <VoxaText variant="caption">{label}</VoxaText>
            <View style={[styles.mark, active && styles.markActive]}>
              <VoxaText variant="caption" style={active ? styles.check : styles.empty}>
                {active ? '✓' : '○'}
              </VoxaText>
            </View>
          </View>
        );
      })}
    </View>
  );
}

function startOfWeekMonday(): Date {
  const now = new Date();
  const day = now.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  start.setDate(now.getDate() + diff);
  return start;
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  day: {
    alignItems: 'center',
    gap: spacing.xs,
    minWidth: 36,
  },
  mark: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markActive: {
    backgroundColor: colors.plum,
  },
  check: {
    color: colors.ivory,
    fontWeight: '700',
  },
  empty: {
    color: colors.line,
  },
});
