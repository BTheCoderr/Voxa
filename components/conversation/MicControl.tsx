import Ionicons from '@expo/vector-icons/Ionicons';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { VoxaText } from '@/components/ui/VoxaText';
import { palette, spacing } from '@/constants/theme';

type Props = {
  label: string;
  muted?: boolean;
  busy?: boolean;
  onPress: () => void;
};

/** The main microphone button. Its label says what a tap will do. */
export function MicControl({ label, muted = false, busy = false, onPress }: Props) {
  return (
    <View style={styles.wrap}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ busy, disabled: busy }}
        disabled={busy}
        onPress={onPress}
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
        {busy ? (
          <ActivityIndicator size="large" color={palette.onAction} />
        ) : (
          <Ionicons name={muted ? 'mic-off-outline' : 'mic-outline'} size={46} color={palette.onAction} />
        )}
      </Pressable>
      <VoxaText variant="lead" accessibilityLiveRegion="polite">
        {label}
      </VoxaText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  button: {
    width: 94,
    height: 94,
    borderRadius: 47,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.action,
  },
  pressed: {
    transform: [{ scale: 0.98 }],
  },
});
