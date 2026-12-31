import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { ChoiceSheet } from '@/components/ui/ChoiceSheet';
import { VoxaText } from '@/components/ui/VoxaText';
import type { LaunchLanguage } from '@/constants/scenarios';
import { palette, radii, spacing } from '@/constants/theme';
import { AVAILABLE_LANGUAGES } from '@/lib/languages/available';
import { launchLanguageLabel } from '@/lib/learningPath/display';
import { t } from '@/lib/i18n/core';

type Props = {
  value: LaunchLanguage;
  onChange: (lang: LaunchLanguage) => void;
};

export function LanguagePathPicker({ value, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const label = launchLanguageLabel(value);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('Learning path, {label}', { label })}
        accessibilityHint={t('Opens the language list')}
        onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.picker, pressed && styles.pressed]}>
        <VoxaText variant="body" style={styles.label}>
          {label}
        </VoxaText>
        <Ionicons name="chevron-down" size={20} color={palette.textPrimary} />
      </Pressable>
      <ChoiceSheet
        visible={open}
        title={t('Learning path')}
        choices={AVAILABLE_LANGUAGES.map(({ hint, id, label }) => ({ id, label: t(label), hint: t(hint) }))}
        value={value}
        onSelect={onChange}
        onClose={() => setOpen(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  picker: {
    alignSelf: 'flex-start',
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: palette.action,
  },
  label: {
    color: palette.textPrimary,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.6,
  },
});
