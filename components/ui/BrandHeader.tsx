import Ionicons from '@expo/vector-icons/Ionicons';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { useDarkSurface } from '@/components/ui/surfaceTone';
import { palette } from '@/constants/theme';
import { t } from '@/lib/i18n/core';

const LOCKUPS = {
  ivory: require('@/assets/images/brand/lockup-on-ivory.png'),
  plum: require('@/assets/images/brand/lockup-on-plum.png'),
};

/** Voxa lockup with an optional profile shortcut. */
export function BrandHeader({ onProfile }: { onProfile?: () => void }) {
  const dark = useDarkSurface();

  return (
    <View style={styles.row}>
      <Image source={LOCKUPS[dark ? 'plum' : 'ivory']} accessibilityLabel={t('Voxa')} style={styles.lockup} />
      {onProfile ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('Open profile')}
          onPress={onProfile}
          style={({ pressed }) => [styles.profile, pressed && styles.pressed]}>
          <Ionicons name="person-circle-outline" size={34} color={palette.textPrimary} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 48,
  },
  lockup: {
    width: 144,
    height: 38,
    marginStart: -2,
  },
  profile: {
    width: 48,
    height: 48,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
});
