import { StyleSheet, View, type ViewProps } from 'react-native';

import { colors, radii } from '@/constants/theme';
import { useVoxaAppearance } from '@/lib/ui/appearance';

type Props = ViewProps & {
  children: React.ReactNode;
  intensity?: number;
};

export function GlassPanel({ children, style, ...rest }: Props) {
  const appearance = useVoxaAppearance();
  return (
    <View style={[styles.panel, appearance === 'immersive' && styles.immersive, style]} {...rest}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    borderRadius: radii.lg,
    backgroundColor: colors.lavender,
    padding: 16,
  },
  immersive: {
    backgroundColor: colors.panel,
  },
});
