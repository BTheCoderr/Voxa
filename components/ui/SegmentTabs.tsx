import { Pressable, StyleSheet, View } from 'react-native';

import { VoxaText } from '@/components/ui/VoxaText';
import { palette, radii, spacing } from '@/constants/theme';

type Props<Id extends string> = {
  tabs: readonly { id: Id; label: string }[];
  value: Id;
  onChange: (id: Id) => void;
};

/** Switches between the parts of one screen. */
export function SegmentTabs<Id extends string>({ tabs, value, onChange }: Props<Id>) {
  return (
    <View accessibilityRole="tablist" style={styles.row}>
      {tabs.map(({ id, label }) => {
        const active = id === value;
        return (
          <Pressable
            key={id}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(id)}
            style={({ pressed }) => [styles.tab, active && styles.active, pressed && styles.pressed]}>
            <VoxaText variant="body" style={active && styles.activeText}>
              {label}
            </VoxaText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  tab: {
    flexGrow: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: palette.controlLine,
  },
  active: {
    borderColor: palette.selected,
    backgroundColor: palette.selected,
  },
  activeText: {
    color: palette.onSelected,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.6,
  },
});
