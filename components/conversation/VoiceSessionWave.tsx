import { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { VoiceWave } from '@/components/ui/VoiceWave';

import type { VoiceSessionPhase } from '@/lib/realtime/voiceSessionTypes';

type Props = {
  phase: VoiceSessionPhase;
};

/** Waveform that breathes while a voice session is active. */
export function VoiceSessionWave({ phase }: Props) {
  const reducedMotion = useReducedMotion();
  const pulse = useRef(new Animated.Value(0)).current;

  const activePulse =
    phase === 'idle' ||
    phase === 'connecting' ||
    phase === 'minting_session' ||
    phase === 'requesting_permission' ||
    phase === 'connected' ||
    phase === 'listening' ||
    phase === 'ai_speaking';

  const liveEnergy = phase === 'listening' || phase === 'ai_speaking' || phase === 'connected';

  useEffect(() => {
    if (!activePulse || reducedMotion) {
      pulse.stopAnimation();
      pulse.setValue(0);
      return;
    }

    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: liveEnergy && phase === 'listening' ? 1100 : liveEnergy ? 1500 : 1300,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: liveEnergy && phase === 'listening' ? 1100 : liveEnergy ? 1500 : 1300,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [activePulse, liveEnergy, phase, pulse, reducedMotion]);

  const scaleY = useMemo(
    () =>
      pulse.interpolate({
        inputRange: [0, 1],
        outputRange:
          phase === 'listening' ? [0.7, 1.15] : phase === 'ai_speaking' ? [0.75, 1.05] : [0.8, 0.95],
      }),
    [pulse, phase],
  );

  return (
    <Animated.View
      style={[
        styles.wrap,
        { transform: [{ scaleY }] },
        (phase === 'error' || phase === 'ended') && styles.inactive,
      ]}>
      <VoiceWave />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignSelf: 'stretch',
  },
  inactive: {
    opacity: 0.55,
  },
});
