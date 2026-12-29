import { Image, Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';

import { VoxaText } from '@/components/ui/VoxaText';
import { colors, spacing } from '@/constants/theme';

type Props = {
  showProfile?: boolean;
};

export function BrandHeader({ showProfile = true }: Props) {
  return (
    <View style={styles.row}>
      <View style={styles.brand}>
        <Image
          source={require('@/assets/images/mark.png')}
          style={styles.mark}
          accessibilityIgnoresInvertColors
        />
        <VoxaText variant="title" style={styles.wordmark}>
          Voxa
        </VoxaText>
      </View>
      {showProfile ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open profile"
          onPress={() => router.push('/(app)/(tabs)/profile')}
          style={styles.profileHit}>
          <View style={styles.profileCircle}>
            <VoxaText variant="caption" style={styles.profileGlyph}>
              ●
            </VoxaText>
          </View>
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
    marginBottom: spacing.lg,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  mark: {
    width: 40,
    height: 40,
  },
  wordmark: {
    fontSize: 28,
    fontWeight: '800',
  },
  profileHit: {
    minWidth: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: colors.plum,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileGlyph: {
    color: colors.plum,
    fontSize: 10,
  },
});
