import { Image, StyleSheet, type ImageStyle, type StyleProp } from 'react-native';

import { useDarkSurface } from '@/components/ui/surfaceTone';

const SOURCES = {
  ivory: require('@/assets/images/brand/wave-on-ivory.png'),
  plum: require('@/assets/images/brand/wave-on-plum.png'),
};

/** Decorative brand waveform. Hidden from screen readers. */
export function VoiceWave({ style }: { style?: StyleProp<ImageStyle> }) {
  const dark = useDarkSurface();

  return (
    <Image
      source={SOURCES[dark ? 'plum' : 'ivory']}
      resizeMode="contain"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no"
      style={[styles.wave, style]}
    />
  );
}

const styles = StyleSheet.create({
  wave: {
    width: '100%',
    height: undefined,
    aspectRatio: 3,
  },
});
