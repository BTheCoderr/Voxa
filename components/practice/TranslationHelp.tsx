import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { VoxaText } from '@/components/ui/VoxaText';
import { palette, spacing } from '@/constants/theme';
import { trackEvent } from '@/lib/analytics/track';
import { t } from '@/lib/i18n/core';

type Props = {
  translation?: string;
  /** What the translation is in. */
  language?: string;
  /** How the line is read, for example in pinyin. */
  romanized?: string;
};

/** Hidden until someone asks, so they can try to understand the line first. */
export function TranslationHelp({ translation, language = t('English'), romanized }: Props) {
  const [open, setOpen] = useState(false);
  if (!translation && !romanized) return null;
  const show = translation ? t('Show in {language}', { language }) : t('Show in Latin letters');

  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => {
          if (!open) trackEvent('translation_shown', { language, romanized: Boolean(romanized) });
          setOpen(!open);
        }}
        style={({ pressed }) => [styles.toggle, pressed && styles.pressed]}>
        <VoxaText variant="caption" style={styles.label}>
          {open ? t('Hide help') : show}
        </VoxaText>
      </Pressable>
      {open ? (
        <View style={styles.help} accessibilityLiveRegion="polite">
          {romanized ? <VoxaText variant="body">{romanized}</VoxaText> : null}
          {translation ? <VoxaText variant="muted">{translation}</VoxaText> : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  toggle: {
    minHeight: 44,
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  pressed: {
    opacity: 0.6,
  },
  label: {
    color: palette.accent,
    fontWeight: '700',
  },
  help: {
    gap: spacing.xs,
  },
});
