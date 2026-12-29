import type { ReactNode } from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';

import { colors } from '@/constants/theme';
import { AppearanceProvider } from '@/lib/ui/appearance';

type Props = ViewProps & {
  children: ReactNode;
  appearance?: 'light' | 'immersive';
};

export function GradientBackground({ children, style, appearance = 'light', ...rest }: Props) {
  return (
    <AppearanceProvider value={appearance}>
      <View
        style={[styles.wrap, appearance === 'immersive' ? styles.immersive : styles.light, style]}
        {...rest}>
        {children}
      </View>
    </AppearanceProvider>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
  },
  light: {
    backgroundColor: colors.ivory,
  },
  immersive: {
    backgroundColor: colors.plum,
  },
});
