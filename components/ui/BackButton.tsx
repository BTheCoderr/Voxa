import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';

import { useSurfaceColors } from '@/components/ui/surfaceTone';

export function BackButton() {
  const colors = useSurfaceColors();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Go back"
      onPress={() => router.back()}
      style={({ pressed }) => [styles.hit, pressed && styles.pressed]}>
      <Ionicons name="chevron-back" size={28} color={colors.textPrimary} />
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
