import Ionicons from '@expo/vector-icons/Ionicons';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SurfaceToneContext } from '@/components/ui/surfaceTone';
import { VoxaText } from '@/components/ui/VoxaText';
import { palette, radii, spacing } from '@/constants/theme';
import { t } from '@/lib/i18n/core';

export type Choice<T extends string> = { id: T; label: string; hint?: string };

type Props<T extends string> = {
  visible: boolean;
  title: string;
  choices: Choice<T>[];
  value: T;
  onSelect: (id: T) => void;
  onClose: () => void;
};

/** Bottom sheet for picking one option. Selecting or tapping outside closes it. */
export function ChoiceSheet<T extends string>({
  visible,
  title,
  choices,
  value,
  onSelect,
  onClose,
}: Props<T>) {
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <SurfaceToneContext.Provider value="ivory">
        <View style={styles.wrap}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('Close')}
            onPress={onClose}
            style={[StyleSheet.absoluteFill, styles.backdrop]}
          />
          <View
            accessibilityViewIsModal
            style={[styles.sheet, { paddingBottom: insets.bottom + spacing.lg }]}>
            <VoxaText variant="title" accessibilityRole="header">
              {title}
            </VoxaText>
            <ScrollView style={styles.list}>
              {choices.map((choice) => {
                const selected = choice.id === value;
                return (
                  <Pressable
                    key={choice.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => {
                      onClose();
                      if (!selected) onSelect(choice.id);
                    }}
                    style={({ pressed }) => [
                      styles.row,
                      selected && styles.rowSelected,
                      pressed && styles.pressed,
                    ]}>
                    <View style={styles.copy}>
                      <VoxaText variant="lead" style={[styles.label, selected && styles.onSelected]}>
                        {choice.label}
                      </VoxaText>
                      {choice.hint ? (
                        <VoxaText variant="caption" style={selected && styles.onSelected}>
                          {choice.hint}
                        </VoxaText>
                      ) : null}
                    </View>
                    {selected ? <Ionicons name="checkmark" size={24} color={palette.onSelected} /> : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </SurfaceToneContext.Provider>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    backgroundColor: 'rgba(33, 15, 38, 0.55)',
  },
  sheet: {
    width: '100%',
    maxWidth: 640,
    maxHeight: '85%',
    alignSelf: 'center',
    padding: spacing.lg,
    borderTopLeftRadius: radii.lg,
    borderTopRightRadius: radii.lg,
    backgroundColor: palette.fill,
  },
  list: {
    flexGrow: 0,
    marginTop: spacing.sm,
  },
  row: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
  },
  rowSelected: {
    backgroundColor: palette.selected,
  },
  pressed: {
    opacity: 0.6,
  },
  copy: {
    flex: 1,
    gap: 2,
  },
  label: {
    fontWeight: '700',
  },
  onSelected: {
    color: palette.onSelected,
  },
});
