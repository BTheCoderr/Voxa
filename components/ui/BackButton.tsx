import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';

import { useSurfaceColors } from '@/components/ui/surfaceTone';

type Props = {
  /** `close` leaves a full-screen session. */
  icon?: 'back' | 'close';
  label?: string;
  onPress?: () => void;
};

export function BackButton({ icon = 'back', label = 'Go back', onPress = () => router.back() }: Props) {
  const colors = useSurfaceColors();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.hit, pressed && styles.pressed]}>
      <Ionicons name={icon === 'close' ? 'close' : 'chevron-back'} size={28} color={colors.textPrimary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hit: {
    width: 48,
    height: 48,
    marginLeft: -10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
});
