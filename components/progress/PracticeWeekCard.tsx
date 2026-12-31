import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';

import { GlassPanel } from '@/components/ui/GlassPanel';
import { VoxaText } from '@/components/ui/VoxaText';
import { palette, radii, spacing } from '@/constants/theme';
import type { PracticeWeek } from '@/lib/progress/practiceWeek';
import { dateLocale, t, tn } from '@/lib/i18n/core';

/** Sessions, minutes and practiced days since Monday. Days without practice stay neutral. */
export function PracticeWeekCard({ week }: { week: PracticeWeek }) {
  return (
    <View style={styles.wrap}>
      <View style={styles.stats}>
        <Stat
          icon="chatbubbles-outline"
          text={tn(week.sessions, '{count} session', '{count} sessions')}
        />
        <Stat
          icon="time-outline"
          text={tn(week.minutes, '{count} minute practiced', '{count} minutes practiced')}
        />
      </View>
      <View style={styles.days}>
        {week.days.map((day) => (
          <View
            key={day.date.toISOString()}
            accessible
            accessibilityLabel={`${day.date.toLocaleDateString(dateLocale(), {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
            })}, ${day.practiced ? t('practiced') : t('no practice')}`}
            style={styles.day}>
            <VoxaText variant="caption" style={day.isToday && styles.today}>
              {day.date.toLocaleDateString(dateLocale(), { weekday: 'narrow' })}
            </VoxaText>
            <View style={[styles.circle, day.practiced && styles.circleDone]}>
              {day.practiced ? <Ionicons name="checkmark" size={18} color={palette.canvas} /> : null}
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

function Stat({ icon, text }: { icon: ComponentProps<typeof Ionicons>['name']; text: string }) {
  return (
    <GlassPanel tone="lavender" style={styles.stat}>
      <Ionicons name={icon} size={28} color={palette.onSelected} />
      <VoxaText variant="lead" style={styles.statText}>
        {text}
      </VoxaText>
    </GlassPanel>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.lg,
  },
  stats: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.xs,
  },
  statText: {
    fontWeight: '700',
    textAlign: 'center',
  },
  days: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  day: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  today: {
    color: palette.textPrimary,
    fontWeight: '800',
  },
  circle: {
    width: 32,
    height: 32,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: palette.controlLine,
  },
  circleDone: {
    borderColor: palette.textPrimary,
    backgroundColor: palette.textPrimary,
  },
});
