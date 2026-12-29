import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, StyleSheet, View } from 'react-native';

import { colors, motion } from '@/constants/theme';

type Props = {
  active?: boolean;
  height?: number;
};

export function Waveform({ active = false, height = 88 }: Props) {
  const pulse = useRef(new Animated.Value(0.72)).current;

  useEffect(() => {
    let cancelled = false;
    let loop: Animated.CompositeAnimation | null = null;

    void AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (cancelled || reduce) {
        pulse.setValue(1);
        return;
      }
      loop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulse, {
            toValue: active ? 1 : 0.86,
            duration: motion.wave / 2,
            useNativeDriver: true,
          }),
          Animated.timing(pulse, {
            toValue: 0.7,
            duration: motion.wave / 2,
            useNativeDriver: true,
          }),
        ]),
      );
      loop.start();
    });

    return () => {
      cancelled = true;
      loop?.stop();
    };
  }, [active, pulse]);

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={active ? 'Listening' : 'Practice waveform'}
      style={[styles.wrap, { height }]}>
      <Animated.View style={[styles.wave, { transform: [{ scaleY: pulse }] }]}>
        {Array.from({ length: 18 }).map((_, index) => (
          <View
            key={index}
            style={[
              styles.bar,
              {
                height: 18 + ((index * 13) % 46),
                backgroundColor: index % 2 ? colors.apricot : '#FF7051',
                opacity: 0.55 + (index % 5) * 0.08,
              },
            ]}
          />
        ))}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    overflow: 'hidden',
    justifyContent: 'center',
  },
  wave: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 3,
  },
  bar: {
    flex: 1,
    borderRadius: 99,
  },
});
